// An imported measurement remains attributable to its actual execution.
// A test with a failed command, missing CPU, different owner arguments,
// changed references or a different round can never stand in for another run.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {digest} = require('../inputs.cjs');
const {read, write, sha, tree, fingerprint, inputs} = require('./identity.cjs');
const {open, verifySubject, reserve, inspected, totals, pending} = require('./batches.cjs');
const {rowsOf, command, receipt, summarize} = require('./results.cjs');

function published(state) {
  verifySubject(state);
  const parts = inspected(state);
  const rows = rowsOf(state.dir);
  assert.deepEqual(rows, parts.map(p => p.row));
  assert.deepEqual(read(path.join(state.dir, 'summary.json')), totals(parts));
  for (const item of parts) {
    assert.deepEqual(tree(path.join(state.dir, item.row.key)), item.receipt.output, 'published output changed');
  }
  return parts;
}

function eligible(item, job, spec, options, files) {
  const {row, receipt:original} = item;
  if (original.shared || row.status !== 'passed' || !row.cpu?.complete) return false;
  if (fingerprint(job, spec.round, spec.identity, files) !== original.fingerprint) return false;
  try {
    // Replay paths passed directly must be identical too. Only directories
    // allocated by the runner for this invocation may have different names.
    const received = command(job, {...options, out:item.dir}, row.command);
    return sha(received) === sha(original.command);
  } catch (error) {
    if (error instanceof assert.AssertionError) return false;
    throw error;
  }
}

function copyOutputs(item, dir) {
  const key = item.row.key;
  for (const [relative, hash] of Object.entries(item.receipt.output)) {
    const source = path.join(item.dir, key, relative), target = path.join(dir, key, relative);
    fs.mkdirSync(path.dirname(target), {recursive:true});
    if (relative.endsWith('.log')) fs.copyFileSync(source, target, fs.constants.COPYFILE_EXCL);
    else {
      try { fs.linkSync(source, target); }
      catch (err) {
        if (err.code !== 'EXDEV') throw err;
        fs.copyFileSync(source, target, fs.constants.COPYFILE_EXCL);
      }
    }
    assert.equal(digest(target), hash, 'different shared artifact ' + target);
  }
}

function reuse(state, folder) {
  const {full, spec} = state;
  const source = open(folder);
  assert.notEqual(folder, state.dir);
  assert.equal(spec.round, source.spec.round, 'no reuse across rounds');
  assert.deepEqual(spec.identity, source.spec.identity, 'different subject or runtime');
  const environment = verifySubject(state);
  const actual = published(source);
  const jobs = new Map(source.full.jobs.map((job, i) => [sha(job), actual[i]]));
  const possible = pending(state).ready.filter(n => jobs.has(sha(full.jobs[n - 1])));
  const candidates = inputs(possible.map(n => full.jobs[n - 1]), full.options);
  const chosen = possible.filter(n => {
    const job = full.jobs[n - 1];
    return eligible(jobs.get(sha(job)), job, spec, full.options, candidates);
  });
  if (!chosen.length) return console.log('No eligible same-round measurements from', folder);
  const records = chosen.map(n => jobs.get(sha(full.jobs[n - 1])));
  const selected = chosen.map(n => full.jobs[n - 1]);
  const files = inputs(selected, full.options), dir = reserve(state, chosen);
  const part = {...full, jobs:selected, options:{...full.options, out:dir}};
  const shared = records.map(item => ({
    original:item.receipt, source:item.dir, sourceSeal:digest(path.join(item.dir, 'seal.json'))
  }));
  const start = {
    round:spec.round, identity:spec.identity, plan:spec.plan, environment, files, numbers:chosen,
    started:new Date().toISOString(), recorder:tree(__dirname), shared, from:folder
  };
  write(path.join(dir, 'start.json'), start);
  write(path.join(dir, 'plan.json'), part);
  for (const item of records) copyOutputs(item, dir);
  const rows = records.map(item => item.row);
  fs.writeFileSync(path.join(dir, 'results.ndjson'), rows.map(row => JSON.stringify(row)).join('\n') + '\n', {flag:'wx'});
  const summary = summarize(rows);
  write(path.join(dir, 'summary.json'), summary);
  write(path.join(dir, 'seal.json'), receipt(dir, start, part, summary));
  console.log('Matched', chosen.length, 'direct executions in round', spec.round, 'from', folder);
}

module.exports = {published, eligible, reuse};
