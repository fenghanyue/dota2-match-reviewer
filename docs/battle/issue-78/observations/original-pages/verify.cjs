#!/usr/bin/env node
// Published rows retain each invocation. A failed attempt may not become a pass.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {parseArgs} = require('node:util');
const {createHash} = require('node:crypto');
const {gzipSync, gunzipSync} = require('node:zlib');
const {plan} = require('./cases.cjs');
const hash = text => createHash('sha256').update(text).digest('hex');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const text = file => fs.readFileSync(file, 'utf8');

function capture(dir) {
  const spec = read(path.join(dir, 'spec.json'));
  const samples = spec.expected.map(({id}) => {
    const base = path.join(dir, id);
    const selected = text(path.join(base, 'passed')).trim();
    assert.match(selected, /^attempt-\d+$/);
    const names = fs.readdirSync(base).filter(s => s !== 'passed').sort();
    assert.equal(names.at(-1), selected);
    const attempts = names.map(name => {
      const folder = path.join(base, name);
      return {time:read(path.join(folder,'time.json')),
        stdout:text(path.join(folder,'stdout.log')), stderr:text(path.join(folder,'stderr.log'))};
    });
    return {id, attempts};
  });
  return {spec, samples};
}

function summary({spec, samples}) {
  const expected = plan();
  for (const key of ['runtime','sources','tests','bridge']) assert.match(spec[key], /^[0-9a-f]{64}$/);
  assert.equal(samples.length, expected.length);
  assert.equal(spec.expected.length, expected.length);
  let totalGroups = 0, totalDraws = 0, seconds = 0, cpu = 0, failures = 0;
  const lines = [['比赛','输入 SHA-256','组数','页面绘制次数','墙钟纳秒','用户态秒','系统态秒','接管的后代进程','输出 SHA-256']];
  for (const [i, {id, identity, draws, checks, text:output}] of expected.entries()) {
    const row = samples[i];
    assert.equal(row.id, id);
    assert.deepEqual(spec.expected[i], {id, sha256:identity, groups:checks.length, draws, assertions:hash(output)});
    assert(row.attempts.length > 0);
    for (const [j, {time, stdout, stderr}] of row.attempts.entries()) {
      assert(Number.isFinite(Date.parse(time.started)));
      assert(Number.isSafeInteger(time.elapsedNs) && time.elapsedNs > 0);
      assert([time.userSeconds,time.systemSeconds].every(t => Number.isFinite(t) && t >= 0));
      assert(time.userSeconds + time.systemSeconds > 0);
      assert(Number.isSafeInteger(time.adopted) && time.adopted >= 0);
      assert.equal(hash(stdout), time.stdout);
      assert.equal(hash(stderr), time.stderr);
      assert(Number.isInteger(time.code));
      if (j + 1 < row.attempts.length) {
        assert(time.code !== 0 || stdout !== output || stderr !== '');
        failures++;
        continue;
      }
      assert.equal(time.code, 0);
      assert.equal(stderr, '');
      assert.equal(stdout, output);
      totalGroups += checks.length;
      totalDraws += draws;
      seconds += time.elapsedNs / 1e9;
      cpu += time.userSeconds + time.systemSeconds;
      lines.push([id, identity, checks.length, draws, time.elapsedNs, time.userSeconds, time.systemSeconds, time.adopted, time.stdout]);
    }
  }
  const table = lines.map(row => row.join('\t') + '\n').join('');
  return {table, matches:expected.length, totalGroups, totalDraws, seconds, cpu, failures};
}

function againstSuite(data, dir, original) {
  const field = original ? 'sources' : 'tests';
  const context = read(path.join(dir,'trial','context.json'));
  assert.equal(context.identity.sources, data.spec[field]);
  assert.equal(context.identity.environment, data.spec.runtime);
  assert.equal(context.identity.legacySuite, original);
  if (original) return;
  const rows = text(path.join(dir,'results.ndjson')).trim().split('\n').map(line => JSON.parse(line));
  const prefix = 'page-test-battle-live-player-traces-';
  const matches = rows.filter(row => row.key.startsWith(prefix));
  assert.equal(matches.length, data.samples.length);
  for (const {id, attempts} of data.samples) {
    const key = prefix + id;
    const row = matches.find(row => row.key === key);
    assert.equal(row.status, 'passed', key);
    assert.deepEqual(row.ids, [id], key);
    assert.equal(text(path.join(dir,key,'stdout.log')), attempts.at(-1).stdout, key);
  }
}

function main() {
  const file = {type:'string'};
  const {values:v} = parseArgs({options:{input:file,archive:file,table:file,before:file,current:file}});
  if (v.input) {
    const data = capture(v.input);
    const {table} = summary(data);
    fs.writeFileSync(v.archive, gzipSync(JSON.stringify(data), {level:9}), {flag:'wx'});
    fs.writeFileSync(v.table, table, {flag:'wx'});
  }
  const data = JSON.parse(gunzipSync(fs.readFileSync(v.archive)));
  const {table, ...report} = summary(data);
  assert.equal(text(v.table), table);
  if (v.before) againstSuite(data, v.before, true);
  if (v.current) againstSuite(data, v.current, false);
  console.log('PASS', JSON.stringify(report));
}
if (require.main === module) main();
module.exports = {hash, summary, againstSuite};
