// Evidence for the failed 13d3fb0 target assertions and their complete repeats.
// Capture only logs and job identities. Gameplay checks stay with the owner.
'use strict';
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {parseArgs} = require('node:util');
const {gzipSync, gunzipSync} = require('node:zlib');
const {failure} = require('../../../../../scripts/battle-tests/original-units.cjs');
const sourceHash = '0823807ccb77718857ddabdd0552a2e3c7add050f892de39e449c7f21727acf2';
const testHash = '8d71538c8aafec14be87c194bd2a82d0a7a8c5b6f9f1134625bd66147c73e5ee';
const sha = input => createHash('sha256').update(input).digest('hex');
const read = (folder, ...parts) => fs.readFileSync(path.join(folder, ...parts), 'utf8');
const prefix = 'raw-test-battle-units-';

function units(folder) {
  const ids = new Map();
  for (const line of read(folder, 'results.ndjson').trimEnd().split('\n')) {
    const row = JSON.parse(line);
    if (!row.key.startsWith(prefix)) continue;
    const id = row.key.slice(prefix.length);
    assert.match(id, /^\d{10}$/);
    assert.deepEqual(row.ids, [id]);
    assert.equal(row.stage, 'raw');
    assert.ok(!ids.has(id));
    ids.set(id, row);
  }
  const plan = JSON.parse(read(folder, 'plan.json'));
  assert.deepEqual([...ids.keys()].sort(),
    plan.jobs.map(row => row.key).filter(key => key.startsWith(prefix)).map(key => key.slice(prefix.length)).sort());
  return ids;
}

function controlSnapshot() {
  const saved = require('../phoenix/units.json');
  assert.equal(sha(saved.error), saved.errorHash);
  assert.equal(sha(saved.output), saved.outputHash);
  assert.match(saved.original, /^[0-9a-f]{64}$/);
  assert.match(saved.corrected, /^[0-9a-f]{64}$/);
  assert.notEqual(saved.original, saved.corrected);
  return saved;
}

function verifyControl(control, id, row, error, relocate) {
  const saved = controlSnapshot();
  assert.equal(control.size, 1);
  assert.equal(saved.id, id);
  assert.equal(row.key, prefix + id);
  const next = control.get(id);
  assert.equal(next?.status, 'passed');
  assert.equal(next.code, 0);
  assert.equal(sha(fs.readFileSync(row.command[3])), saved.original);
  assert.equal(sha(fs.readFileSync(next.command[3])), saved.corrected);
  const portable = text => text.replaceAll(/^    at (?:run \(|main \()?(\/.*)\/scripts\/test-battle(?:-units)?\.cjs:/gm,
    (match, dir) => match.replace(dir, '<checkout>'));
  if (relocate) assert.equal(portable(error), portable(saved.error));
  else assert.equal(error, saved.error);
  return saved.output;
}

function readEvidence(original, repeat, independent, relocate) {
  const records = [], before = units(original), after = units(repeat), control = units(independent);
  assert.equal(before.size, 147);
  for (const [id, row] of before) {
    if (row.status === 'passed') continue;
    assert.equal(row.status, 'failed');
    assert.equal(row.code, 1);
    const error = read(original, row.key, 'stderr.log');
    const failed = failure(error);
    if (!failed) {
      assert.equal(verifyControl(control, id, row, error, relocate), read(independent, row.key, 'stdout.log'));
      continue;
    }
    assert.equal(failed.id, id);
    const next = after.get(id);
    assert.equal(next?.status, 'passed');
    assert.equal(next.code, 0);
    const lines = read(repeat, next.key, 'stdout.log').split('\n').filter(s => s.startsWith('OBSERVED '));
    assert.equal(lines.length, 1);
    records.push({id, error, output:lines[0]});
  }
  assert.equal(records.length, after.size);
  assert.equal(records.length, 53);
  return records.sort((a, b) => a.id.localeCompare(b.id));
}

function summarize(records) {
  const report = [['id', 'midpointMs', 'flightHandle', 'firstKey', 'firstTarget', 'firstCast', 'allReplacements',
    'byKey', 'originalErrorSHA256', 'observationSHA256']];
  let previous = '';
  for (const {id, error, output} of records) {
    assert.match(id, /^\d{10}$/);
    assert.ok(id > previous);
    previous = id;
    assert.match(output, /^OBSERVED \{.*\}$/);
    const proof = JSON.parse(output.slice(9));
    assert.equal(proof.errorHash, sha(error));
    assert.equal(proof.testHash, testHash);
    assert.equal(proof.sourceHash, sourceHash);
    const {failed, observed} = proof;
    assert.deepEqual(failed, failure(error));
    assert.equal(failed.id, id);
    const first = observed.filter(row => row.handle === failed.handle && row.ms === failed.ms);
    assert.equal(first.length, 1);
    const counts = new Map(), unique = new Set();
    for (const {ms, key, handle, target, cast} of observed) {
      assert.match(key, /^[a-z][a-z0-9_]*$/);
      assert.ok([ms, handle, target, cast].every(Number.isSafeInteger));
      assert.ok(ms >= 0 && handle > 0 && target > 0 && cast >= -1);
      const identity = [ms, handle, key, target, cast].join('/');
      assert.ok(!unique.has(identity), 'repeated projection in ' + id);
      unique.add(identity);
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    const byKey = [...counts.keys()].sort().map(key => key + '=' + counts.get(key)).join(',');
    report.push([id, failed.ms, failed.handle, first[0].key, first[0].target, first[0].cast,
      observed.length, byKey, proof.errorHash, sha(output)]);
  }
  return report.map(row => row.join('\t') + '\n').join('');
}

// Linux checkouts may use different absolute roots. For an explicit re-run
// permit only that prefix to differ, after verifying each unmodified log.
function portable(records) {
  summarize(records);
  return records.map(({id, error, output}) => {
    const root = /^    at checkTargets \((\/.*)\/scripts\/test-battle-units\.cjs:108:10\)$/m.exec(error)[1];
    const path = root + '/scripts/test-battle-units.cjs';
    assert.equal(error.split(path).length, 4);
    const normalized = error.replaceAll(path, '<checkout>/scripts/test-battle-units.cjs');
    const proof = JSON.parse(output.slice(9));
    proof.errorHash = sha(normalized);
    return {id, error:normalized, proof};
  });
}

function main(args) {
  const file = {type:'string'};
  const {values} = parseArgs({args, options:{original:file, repeat:file, control:file, save:{type:'boolean'}, portable:{type:'boolean'}}});
  assert.ok(!values.portable || (values.original && !values.save));
  const archive = path.join(__dirname, 'records.jsonl.gz');
  const table = path.join(__dirname, 'records.tsv');
  assert.equal(Boolean(values.original), Boolean(values.repeat));
  assert.equal(Boolean(values.original), Boolean(values.control));
  const actual = values.original && readEvidence(values.original, values.repeat, values.control, values.portable);
  if (values.save) {
    assert.ok(actual);
    assert.ok(!fs.existsSync(archive) && !fs.existsSync(table));
    const summary = summarize(actual);
    const text = actual.map(entry => JSON.stringify(entry) + '\n').join('');
    fs.writeFileSync(archive, gzipSync(text, {level:9}), {flag:'wx'});
    fs.writeFileSync(table, summary, {flag:'wx'});
  }
  if (!actual) controlSnapshot();
  const recorded = gunzipSync(fs.readFileSync(archive)).toString().trimEnd().split('\n').map(line => JSON.parse(line));
  const expected = fs.readFileSync(table, 'utf8');
  function verify(data) {
    assert.equal(summarize(data), expected);
  }
  verify(recorded);
  if (values.portable) {
    assert.deepEqual(portable(actual), portable(recorded));
  } else if (actual) assert.deepEqual(actual, recorded);
  const [first, ...tail] = recorded;
  const proof = JSON.parse(first.output.slice(9));
  for (const mutated of [tail, [first, first, ...tail], [{...first, error:first.error + ' '}, ...tail]])
    assert.throws(() => verify(mutated), assert.AssertionError);
  for (const change of [
    row => { row.failed.handle++; },
    row => { row.observed[0].target++; },
    row => { row.observed.push(row.observed[0]); },
    row => { row.observed.splice(0,1); },
    row => { row.testHash = sourceHash; }
  ]) {
    const changed = structuredClone(proof);
    change(changed);
    const output = 'OBSERVED ' + JSON.stringify(changed);
    assert.throws(() => verify([{...first, output}, ...tail]), assert.AssertionError);
  }
  const clone = error => ({...first, error, output:'OBSERVED ' + JSON.stringify({...proof, errorHash:sha(error)})});
  const relocated = clone(first.error.replaceAll('/scripts/test-battle-units.cjs', '/nested/scripts/test-battle-units.cjs'));
  assert.deepEqual(portable([relocated]), portable([first]));
  const drift = clone(relocated.error.replace(':255:16', ':255:17'));
  assert.throws(() => assert.deepEqual(portable([drift]), portable([first])), assert.AssertionError);
  const n = recorded.reduce((total, entry) => total + JSON.parse(entry.output.slice(9)).observed.length, 0);
  console.log('PASS', recorded.length, 'unit replays,', n, 'replacement observations, 9 rejected edits');
}
if (require.main === module) main(process.argv.slice(2));
module.exports = {summarize, readEvidence};
