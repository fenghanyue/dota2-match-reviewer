// Exercise the same receipt path with an isolated tiny subject. No external
// files, downloaded archives or production Dota rules are needed.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {parse} = require('../../run-battle-tests.cjs');
const {samples} = require('../catalog.cjs');
const {selection, prepare, open, pending, execute, inspected, merge} = require('./batches.cjs');
const {read, sha, fingerprint} = require('./identity.cjs');
const {rowsOf, command} = require('./results.cjs');

function malformed() {
  assert.deepEqual(selection('4,2-3,1', 4), [1,2,3,4]);
  assert.deepEqual(selection('all', 2), [1,2]);
  for (const input of ['1,1','1-2,2','4-3','1-5','0','0-3','NaN','2,','3.0','','-1']) {
    assert.throws(() => selection(input, 4));
  }
  const job = {script:'check', ids:['123'], old:[], args:['{file}']};
  const input = {'replays/123.json':'digest'};
  const key = fingerprint(job, 1, 'same', input);
  assert.notEqual(key, fingerprint(job, 2, 'same', input));
  assert.notEqual(key, fingerprint({...job, env:{VISION:'1'}}, 1, 'same', input));
  assert.notEqual(key, fingerprint(job, 1, 'same', {'replays/123.json':'other'}));
  assert.notEqual(key, fingerprint(job, 1, 'different', input));
  assert.throws(() => fingerprint(job, 1, 'same', {}));
  const singleOld = {...job, key:'old', old:['123'], legacy:'archive', args:['{oldfile}','{file}']};
  const base = path.resolve('synthetic');
  const options = {root:base, replays:base, legacy:base, out:base};
  const recorded = [process.execPath, '--expose-gc', path.join(base, 'check'),
    path.join(base, 'archive', '123.json'),path.join(base,'123.json')];
  assert.deepEqual(command(singleOld, options, recorded), recorded);
}

function fixture(dir) {
  const root = path.join(dir, 'runner'), replays = path.join(dir, 'replays'), out = path.join(dir, 'run');
  fs.mkdirSync(path.join(root, 'scripts'), {recursive:true});
  fs.mkdirSync(replays);
  const script = path.join(root, 'scripts/test-battle.cjs');
  const source = "console.log(JSON.parse(require('fs').readFileSync(process.argv[2])).id);";
  fs.writeFileSync(script, source);
  const ids = samples().groups.all.slice(0, 3);
  const write = id => fs.writeFileSync(path.join(replays, id + '.json'), JSON.stringify({id}));
  const options = parse(['--root',root,'--legacy-suite','--stage','real','--replays',replays,
    '--out',out,'--only','test-battle.cjs', ...ids.flatMap(id => ['--id',id])]);
  write(ids[0]);
  write(ids[1]);
  prepare(options, 1);
  const state = open(out);
  assert.deepEqual(pending(state), {ready:[1,2], waiting:[3], claimed:[]});
  write(ids[2]);
  assert.equal(execute(state, [2,3]).passed, 2);
  assert.deepEqual(pending(state), {ready:[1], waiting:[], claimed:[2,3]});
  assert.throws(() => merge(state), /incomplete coverage/);
  assert.throws(() => execute(state, [2]), /already claimed/);
  fs.appendFileSync(script, '\n');
  assert.throws(() => execute(state, [1]), /source or runtime changed/);
  fs.writeFileSync(script, source);
  assert.equal(execute(state, [1]).passed, 1);
  const ordered = inspected(state);
  assert.deepEqual(ordered.map(part => part.row.ids[0]), ids);
  const first = ordered[0], file = path.join(first.dir, first.row.key, 'stdout.log');
  const bytes = fs.readFileSync(file);
  fs.appendFileSync(file, '\n');
  assert.throws(() => inspected(state), /modified batch/);
  fs.writeFileSync(file, bytes);
  fs.appendFileSync(path.join(replays, ids[0] + '.json'), '\n');
  assert.throws(() => inspected(state), /different inputs/);
  write(ids[0]);
  const altered = [...first.row.command];
  altered[1] = '--changed';
  assert.throws(() => command(state.full.jobs[0], options, altered), /command changed/);
  assert.equal(merge(state).passed, 3);
  assert.deepEqual(rowsOf(out).map(sha), ordered.map(entry => sha(entry.row)));
  assert.equal(read(path.join(out, 'summary.json')).jobs, 3);
  for (const entry of ordered) {
    const log = path.join(out, entry.row.key, 'stdout.log');
    assert.equal(fs.readFileSync(log, 'utf8').trim(), entry.row.ids[0]);
  }
  assert.throws(() => merge(state), /already merged/);
  return {options, out};
}

function test(extra) {
  malformed();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'battle-trials-'));
  try {
    const loaded = fixture(dir);
    if (extra) extra(loaded);
    console.log('PASS disjoint jobs, strict commands, missing inputs, source and receipt integrity, ordered merge');
  } finally {
    fs.rmSync(dir, {recursive:true, force:true});
  }
}

if (require.main === module) test();
module.exports = {test};
