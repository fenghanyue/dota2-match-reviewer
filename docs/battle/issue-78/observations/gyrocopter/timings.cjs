#!/usr/bin/env node
// Verify command parity, ordered outputs, inputs and repeated checks before
// publishing the raw trials. The separate legacy-player invocation is untimed.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {parseArgs} = require('node:util');
const {read, table} = require('./report.cjs');
const reference = require('../../../../../battle/heroes/gyrocopter/history.json');
const sha = data => createHash('sha256').update(data).digest('hex');
const json = file => JSON.parse(fs.readFileSync(file));
const lines = bytes => bytes.toString('utf8').trimEnd().split(/\r?\n/);
const median = vals => [...vals].sort((a,b) => a - b)[1];

function trial(base, side, round) {
  const dir = path.join(base, side, String(round));
  const row = json(path.join(dir, 'ok.json'));
  assert.deepEqual(row, json(path.join(dir, 'finished.json')));
  const {elapsedNs, status, userSeconds, systemSeconds, stdout, stderr, ...start} = row;
  assert.deepEqual(start, json(path.join(dir, 'started.json')));
  assert.equal(row.side, side);
  assert.equal(row.round, round);
  assert.equal(status, 0);
  assert.deepEqual(start.command, ['node', 'scripts/test-battle-gyrocopter.cjs', '{replays}']);
  assert.deepEqual(start.env, {REPLAY_BOUNDARY_VISION:'1'});
  assert.deepEqual(start.inputs, Object.fromEntries(Object.entries(reference).map(([id,r]) => [id, r['13d3fb0']])));
  assert(Number.isSafeInteger(elapsedNs) && elapsedNs > 0);
  assert(Number.isFinite(userSeconds) && userSeconds > 0);
  assert(Number.isFinite(systemSeconds) && systemSeconds >= 0);
  for (const key of ['environment','sources']) assert.match(row.subject[key], /^[a-f0-9]{64}$/);
  const output = fs.readFileSync(path.join(dir, 'real.log'));
  assert.equal(sha(output), stdout);
  assert.equal(sha(fs.readFileSync(path.join(dir, 'real.err'))), stderr);
  const old = fs.readFileSync(path.join(base, side, 'legacy.jsonl'));
  const checks = read(lines(old), lines(output));
  return {row:{...row, legacy:sha(old)}, checks};
}

function summarize(input) {
  let conditions, referenceRows;
  const moments = new Set(), results = {};
  for (const side of ['before', 'current']) {
    const runs = [];
    for (const number of [1, 2, 3]) {
      const {row, checks} = trial(input, side, number);
      assert(Number.isFinite(Date.parse(row.start)) && !moments.has(row.start));
      moments.add(row.start);
      conditions ??= row.subject.environment;
      referenceRows ??= checks;
      assert.equal(row.subject.environment, conditions);
      assert.deepEqual(checks, referenceRows);
      if (runs.length) assert.equal(row.subject.sources, runs[0].subject.sources);
      runs.push(row);
    }
    results[side] = {
      medianWallSeconds:median(runs.map(row => row.elapsedNs / 1e9)),
      medianCpuSeconds:median(runs.map(row => row.userSeconds + row.systemSeconds)),
      runs
    };
  }
  return {results, checks:table(referenceRows, referenceRows)};
}

function main(args) {
  const string = {type:'string'};
  const {values} = parseArgs({args, options:{input:string, timings:string, table:string}});
  assert(values.input && values.timings && values.table, 'pass --input, --timings and --table');
  const {results, checks} = summarize(values.input);
  fs.writeFileSync(values.timings, JSON.stringify(results, null, 2) + '\n', {flag:'wx'});
  fs.writeFileSync(values.table, checks, {flag:'wx'});
}
if (require.main === module) main(process.argv.slice(2));
module.exports = {trial, summarize};
