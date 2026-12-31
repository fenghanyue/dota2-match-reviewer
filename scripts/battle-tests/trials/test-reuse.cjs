'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {test} = require('./test-trials.cjs');
const {prepare, open, pending, reserve, inspected, merge} = require('./batches.cjs');
const {published, eligible, reuse} = require('./reuse.cjs');
const {inputs} = require('./identity.cjs');

test(({options, out}) => {
  const source = open(out), [sample] = inspected(source);
  const job = source.full.jobs[0];
  const current = inputs([job], options);
  if (!sample.row.cpu.complete) return;
  const valid = eligible;
  assert(valid(sample, job, source.spec, options, current));
  for (const status of ['failed','missing']) {
    const item = {...sample, row:{...sample.row, status}};
    assert(!valid(item, job, source.spec, options, current));
  }
  assert(!valid(sample, job, source.spec, {...options,replays:options.replays+'-new'}, current));
  assert(!valid(sample, {...job, args:['{file}','--extra']}, source.spec, options, current));
  assert(!valid(sample, job, source.spec, options, {...current, [Object.keys(current)[0]]:'changed'}));
  const target = path.join(path.dirname(out), 'same-round');
  prepare({...options, out:target}, 1);
  const state = open(target);
  const {archive} = require('./recovery.cjs');
  const part = reserve(state, [2,3]);
  assert.throws(() => archive(state, 2), /worker still running/);
  const fs = require('node:fs'), file = path.join(part, 'worker.json');
  const worker = JSON.parse(fs.readFileSync(file));
  fs.writeFileSync(file, JSON.stringify({...worker, pid:2147483647}));
  archive(state, 2);
  assert.deepEqual(pending(state).ready, [1,2,3]);
  reuse(state, out);
  assert.throws(() => archive(state, 1), /sealed batch/);
  assert.deepEqual(pending(state).claimed, [1,2,3]);
  const summary = merge(state);
  assert.equal(summary.execution.jobs, 0);
  assert.equal(summary.shared.jobs, 3);
  assert.equal(summary.passed, 3);
  assert(published(state).every(entry => entry.receipt.shared));
  const later = path.join(path.dirname(out), 'next-round');
  prepare({...options, out:later}, 2);
  assert.throws(() => reuse(open(later), out), /no reuse across rounds/);
  assert.deepEqual(pending(open(later)).claimed, []);
  console.log('PASS exact same-round receipts, retained timings and rejected changes');
});
