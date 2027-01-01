#!/usr/bin/env node
'use strict';
const path = require('node:path');
const assert = require('node:assert/strict');
const {parseArgs} = require('node:util');
const {root, plan, stamp} = require('./cases.cjs');
const {digest} = require(path.join(root, 'scripts/battle-tests/inputs.cjs'));
const {inspectPage} = require('../driver.cjs');

async function main() {
  const text = {type:'string'};
  const {values} = parseArgs({options:{
    baseline:text, file:text, stamp:{type:'boolean'}, owner:{type:'string',multiple:true,default:[]}
  }});
  const baseline = path.resolve(values.baseline);
  assert.notEqual(baseline, root);
  if (values.stamp) {
    assert(!values.file && !values.owner.length);
    return console.log(JSON.stringify(stamp(baseline)));
  }
  const file = path.resolve(values.file);
  const id = path.basename(file, '.json');
  const sample = plan(values.owner).find(row => row.id === id);
  assert(sample, 'missing page checks for ' + id);
  assert.equal(digest(file), sample.identity, 'unexpected replay bytes ' + id);
  const draws = await inspectPage(baseline, file, id, sample.checks);
  assert.equal(draws.length, sample.checks.length);
  for (const [i, n] of draws.entries()) {
    const test = sample.checks[i];
    console.log('PASS', id, test.id, test.key, test.layer, n, 'page draws');
  }
  const total = draws.reduce((a,b) => a + b, 0);
  assert.equal(total, sample.draws);
  assert.equal(digest(file), sample.identity, 'replay changed while running');
  console.log('PASS', id, draws.length, 'traces', total, 'official page draws');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
