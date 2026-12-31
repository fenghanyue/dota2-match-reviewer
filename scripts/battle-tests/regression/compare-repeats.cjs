// Verify a targeted control run without replacing a single original outcome.
// Example: the old player rejected one of the inputs to a whole-group test.
// Keep all other inputs, the original program, group size and order fixed.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {parseArgs} = require('node:util');
const {digest} = require('../inputs.cjs');
const {open} = require('../trials/batches.cjs');
const {published} = require('../trials/reuse.cjs');
const {read,inputPaths,sha} = require('../trials/identity.cjs');

function collect(directories, full) {
  const jobs = new Map();
  for (const folder of directories) {
    const state = open(path.resolve(folder));
    if (full) assert.equal(state.full.impact.full, true);
    const entries = published(state);
    const inputs = new Map();
    for (const [i,entry] of entries.entries()) {
      const {dir,row,receipt} = entry, job = state.full.jobs[i];
      assert.ok(!jobs.has(job.key), 'duplicate job ' + job.key);
      assert.ok(row.status !== 'missing' && row.cpu.complete);
      if (!inputs.has(dir)) inputs.set(dir, read(path.join(dir,'start.json')).files);
      const files = inputPaths(job).map(k => [k,inputs.get(dir)[k]]);
      assert.ok(files.every(([,hash]) => /^[0-9a-f]{64}$/.test(hash)), 'incomplete ' + job.key);
      const {round,identity} = state.spec;
      jobs.set(job.key, {
        job,round,identity,files,status:row.status,seconds:row.seconds,cpuSeconds:row.cpu.seconds,
        output:receipt.output,shared:!!receipt.shared
      });
    }
  }
  return jobs;
}

function compare(original, repeats, match, exported) {
  const target = 'replays/' + match + '.json';
  const expected = new Set([...original].filter(([,v]) => v.job.ids.includes(match)).map(([k]) => k));
  assert.ok(expected.size > 0, 'no affected jobs');
  const count = expected.size;
  let before;
  const rows = [];
  for (const [key, next] of repeats) {
    const prev = original.get(key);
    assert.ok(prev, 'unrelated job ' + key);
    for (const field of ['job','identity','round']) assert.deepEqual(next[field],prev[field],field+' '+key);
    const changed = expected.delete(key);
    const files = prev.files.map(([name,hash]) => {
      if (name !== target) return [name,hash];
      assert.ok(changed && hash !== exported);
      before ??= hash;
      assert.equal(hash,before);
      return [name,exported];
    });
    assert.deepEqual(next.files,files,'unauthorized input difference ' + key);
    if (changed) {
      assert.ok(files.some(([name]) => name === target));
      assert.equal(next.shared,false,'changed input requires direct execution');
    }
    const evidence = v => ({
      status:v.status,shared:v.shared,seconds:v.seconds,cpuSeconds:v.cpuSeconds,
      inputHash:sha(v.files),output:v.output
    });
    rows.push({key,ids:next.job.ids,changed,planHash:sha(next.job),
               original:evidence(prev),repeat:evidence(next)});
  }
  assert.deepEqual([...expected],[],'affected jobs omitted');
  return {match,before,exported,affected:count,rows};
}

function main() {
  const list = {type:'string',multiple:true};
  const {values:v} = parseArgs({options:{
    original:list,repeat:list,match:{type:'string'},replays:{type:'string'}
  }});
  assert.match(v.match,/^[1-9][0-9]+$/);
  const report = compare(collect(v.original,true),collect(v.repeat,false),v.match,
    digest(path.join(v.replays,v.match+'.json')));
  console.log(JSON.stringify(report,null,2));
  if (report.rows.some(row => row.repeat.status !== 'passed')) process.exitCode = 1;
}

if (require.main === module) main();
module.exports = {compare};
