// Bind every realtime job in a page plan to its original and repeated receipts.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {parseArgs} = require('node:util');
const trials = '../../../../scripts/battle-tests/trials/';
const {inputPaths, read, sha} = require(trials + 'identity.cjs');
const {verifyPart, command} = require(trials + 'results.cjs');
const {verify, summarize, negatives} = require('./realtime-proof.cjs');

function capture(root) {
  const full = read(path.join(root, 'plan.json'));
  const jobs = new Map();
  full.jobs.forEach((job, i) => {
    if (job.realtime && job.stage === 'page') jobs.set(i + 1, job);
  });
  assert.ok(jobs.size > 0, 'no realtime job');
  const base = path.join(root, 'trial', 'parts');
  const byNumber = new Map();
  for (const key of fs.readdirSync(base)) {
    const dir = path.join(base, key);
    const selection = read(path.join(dir, 'start.json')).numbers;
    if (!selection.some(n => jobs.has(n))) continue;
    const {start, plan, rows, manifest} = verifyPart(dir);
    assert.ok(!start.shared, 'require a fresh execution');
    for (const [i, number] of selection.entries()) {
      if (!jobs.has(number)) continue;
      assert.ok(!byNumber.has(number));
      const job = jobs.get(number);
      assert.deepEqual(job, plan.jobs[i]);
      const receipt = manifest.jobs[i], result = rows[i];
      assert.equal(receipt.number, number);
      const argv = command(job, plan.options, result.command);
      const files = Object.fromEntries(inputPaths(job).map(f => [f, start.files[f]]));
      const log = name => fs.readFileSync(path.join(dir, job.key, name + '.log'), 'utf8');
      const item = {
        number, job, identity:start.identity, round:start.round, files, argv, receipt, result,
        recorded:start.started, seal:sha(manifest), stdout:log('stdout'), stderr:log('stderr')
      };
      byNumber.set(number, item);
    }
  }
  assert.equal(byNumber.size, jobs.size);
  return [...jobs.keys()].map(k => byNumber.get(k));
}

function main(args) {
  const {values} = parseArgs({args, options:{
    input:{type:'string', multiple:true}, report:{type:'string'}, save:{type:'boolean'}
  }});
  assert.ok(values.report);
  const data = values.input && values.input.map(capture);
  if (data) verify(data);
  if (values.save) {
    assert.ok(data);
    fs.writeFileSync(values.report, JSON.stringify(data, null, 2) + '\n', {flag:'wx'});
  }
  const evidence = read(values.report);
  if (data) assert.deepEqual(data, evidence);
  verify(evidence);
  negatives(evidence);
  console.log(summarize(evidence));
}

if (require.main === module) main(process.argv.slice(2));
module.exports = {capture};
