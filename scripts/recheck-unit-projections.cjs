#!/usr/bin/env node
// Read a finished legacy --stage raw run. Supplement only a documented
// projection mismatch and preserve the complete original run, including errors.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {parseArgs} = require('node:util');
const {catalog, root, json} = require('./battle-tests/catalog.cjs');
const {digest} = require('./battle-tests/inputs.cjs');
const {run} = require('./battle-tests/execute.cjs');
const {failure, verifyCheckout, script} = require('./battle-tests/original-units.cjs');

function supplement(old, row, source, checkout) {
  if (old.script !== script || old.stage !== 'raw' || row.status !== 'failed') return;
  assert.equal(old.ids.length, 1);
  const [mid] = old.ids;
  assert.match(mid, /^\d{10}$/);
  assert.equal(old.key, 'raw-test-battle-units-' + mid);
  assert.equal(row.key, old.key);
  assert.equal(row.stage, old.stage);
  assert.deepEqual(row.ids, old.ids);
  assert.deepEqual(old.streams, ['units', 'treads']);
  assert.deepEqual(old.args, ['{file}', '{units}', '{treads}']);
  assert.equal(old.mapOutput, 'proof');
  assert.equal(row.command[2], path.join(checkout, script));
  assert.equal(row.code, 1);
  const log = path.join(source, old.key, 'stderr.log');
  const failed = failure(fs.readFileSync(log, 'utf8'));
  if (!failed) return;
  assert.equal(failed.id, mid);
  return {...old, original:failed, args:['--observe-original', checkout, log, digest(log), ...old.args]};
}

function main(args) {
  const flag = {type:'string'};
  const {values: cli} = parseArgs({args, options:{results:flag, out:flag}});
  assert(cli.results && cli.out, 'use --results LEGACY_RAW_RUN --out NEW_RESULTS');
  const source = path.resolve(cli.results), out = path.resolve(cli.out);
  const plan = json(path.join(source, 'plan.json'));
  assert.equal(plan.options.legacySuite, true);
  assert.ok(!plan.options.supplement);
  const checkout = plan.options.root;
  verifyCheckout(checkout);
  const lines = fs.readFileSync(path.join(source, 'results.ndjson'), 'utf8').trim().split(/\r?\n/);
  const results = new Map(lines.map(line => {
    const row = JSON.parse(line);
    return [row.key, row];
  }));
  assert.equal(results.size, lines.length);
  assert.equal(results.size, plan.jobs.length);
  const jobs = plan.jobs.map(test => supplement(test, results.get(test.key), source, checkout)).filter(Boolean);
  assert.ok(jobs.length, 'no failed legacy projection checks to reproduce');
  const options = {...plan.options, root, out, supplement:source, stages:['raw']};
  const scheduled = {impact:{full:false, reason:'supplement to ' + source, ids:jobs.flatMap(test => test.ids)},
    jobs, options};
  fs.mkdirSync(out, {recursive:true});
  assert.deepEqual(fs.readdirSync(out), []);
  fs.writeFileSync(path.join(out, 'plan.json'), JSON.stringify(scheduled, null, 2) + '\n', {flag:'wx'});
  const summary = run(scheduled, options, catalog({legacySuite:true}));
  if (summary.failed || summary.missing) process.exitCode = summary.failed ? 1 : 2;
}
if (require.main === module) main(process.argv.slice(2));
module.exports = {supplement};
