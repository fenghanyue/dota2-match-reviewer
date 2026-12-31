#!/usr/bin/env node
// A source's verify(data, loadPlayer) runs unmodified against both players.
// Only compare byte-identical inputs here. Corrected inputs have separate tests.
'use strict';
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {parseArgs} = require('node:util');
const root = path.resolve(__dirname, '../../..');
const sha = input => createHash('sha256').update(input).digest('hex');

function compare(owner, oldData, newData, verify, oldLoader, newLoader) {
  assert.ok(oldData.equals(newData), 'example inputs differ for ' + owner);
  const evaluate = (data, loader) => {
    const input = JSON.parse(data), expected = input.id;
    const result = verify(input, loader);
    assert.ok(result && typeof result.id === 'string' && result.id === expected,
      'missing or incorrect match in ' + owner);
    return JSON.stringify(result) + '\n';
  };
  const original = evaluate(oldData, oldLoader);
  const current = evaluate(newData, newLoader);
  assert.equal(current, original, 'player discrepancy for ' + owner);
  return {owner, sourceSha256:sha(oldData), baselineHash:sha(original), exportedHash:sha(current),
    observations:JSON.parse(current)};
}

function main() {
  const name = {type:'string'};
  const {values:v} = parseArgs({options:{source:name, baseline:name, before:name, replays:name}});
  assert.match(v.source, /^battle\/(heroes|units|items|events)\/[a-z0-9_]+$/);
  const dir = path.join(root, v.source), owner = path.basename(dir);
  const cases = require(path.join(dir, 'cases.json'));
  const tests = cases.filter(c => c.script === v.source + '/evidence-replay.cjs' && c.stage === 'real');
  assert.equal(tests.length, 1);
  assert.equal(tests[0].samples.length, 1);
  const file = tests[0].samples[0] + '.json';
  const oldData = fs.readFileSync(path.resolve(v.before, file));
  const newData = fs.readFileSync(path.resolve(v.replays, file));
  const {verify} = require(path.join(dir, 'evidence-replay.cjs'));
  const baseline = require(path.resolve(v.baseline, 'scripts/test-battle.cjs'));
  const report = compare(owner, oldData, newData, verify, baseline.load, require('../player.cjs').load);
  console.log(JSON.stringify(report, null, 2));
}
if (require.main === module) main();
module.exports = {compare};
