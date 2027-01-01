// Re-open the early batches and recover the direct execution behind each row.
// The public archive contains the normalized hashes, never local file names.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {digest} = require('../../../../scripts/battle-tests/inputs.cjs');
const {read, sha, inputPaths} = require('../../../../scripts/battle-tests/trials/identity.cjs');
const {open} = require('../../../../scripts/battle-tests/trials/batches.cjs');
const {published} = require('../../../../scripts/battle-tests/trials/reuse.cjs');
const {command} = require('../../../../scripts/battle-tests/trials/results.cjs');

function direct(dir, label, variant, round) {
  const state = open(dir), {spec,full} = state;
  assert.equal(spec.round,round);
  assert.equal(spec.identity.legacySuite,variant==='before');
  const locks = new Map();
  return published(state).map(({row,receipt,dir:work},i) => {
    assert(!receipt.shared && row.cpu?.complete && !row.signal && Number.isInteger(row.code));
    if (!locks.has(work)) locks.set(work,{
      seal:digest(path.join(work,'seal.json')),
      files:read(path.join(work,'start.json')).files
    });
    const {seal,files} = locks.get(work);
    const job = full.jobs[i], evidence = inputPaths(job).map(key=>{
      assert(files[key]);
      return [key,files[key]];
    });
    const argv = receipt.command || command(job,{...full.options,out:work},row.command);
    return {
      label, variant, round, stage:row.stage, key:row.key, status:row.status, code:row.code,
      ids:job.ids, seconds:row.seconds, cpuSeconds:row.cpu.seconds,
      userSeconds:row.cpu.userSeconds, systemSeconds:row.cpu.systemSeconds,
      command:sha([job,argv]), input:sha(evidence), output:sha(receipt.output),
      subject:spec.identity.sources, runtime:spec.identity.environment,
      execution:sha({number:receipt.number,source:work,seal}), result:receipt.result
    };
  });
}

function extract(root) {
  const early=[];
  for (const round of [2,3]) for (const version of ['before','exported']) {
    const label='early-ringmaster-real';
    const dir=path.join(root,'round-'+round,version,label);
    const rows=direct(dir,label,version==='before'?'before':'current',round);
    early.push(...rows);
  }
  return {early};
}
module.exports={direct,extract};
