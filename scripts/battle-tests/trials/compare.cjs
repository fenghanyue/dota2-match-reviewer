#!/usr/bin/env node
// Inspect every sealed row. Only hashes of local command paths and machine
// identifiers leave the workspace, alongside unrounded measured durations.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {parseArgs} = require('node:util');
const {gzipSync} = require('node:zlib');
const {digest} = require('../inputs.cjs');
const {read, write, sha, inputPaths} = require('./identity.cjs');
const {open} = require('./batches.cjs');
const {published} = require('./reuse.cjs');
const {command} = require('./results.cjs');
const {calibrate} = require('./rollup.cjs');

function checkedFolder(dir, owner, variant, round) {
  const state = open(dir), {full, spec} = state, {options, impact} = full;
  assert.equal(spec.round, round);
  assert.equal(options.legacySuite, variant === 'before');
  assert(!impact.full && !options.modules.length && !options.ids.length && !options.only.length);
  assert.deepEqual(impact.owners, [owner]);
  const parts = published(state);
  const first = new Map(), inputs = {}, rows = [];
  const active = new Set(impact.ids);
  for (const [i, {row, receipt, dir:work}] of parts.entries()) {
    assert(row.cpu?.complete && row.command?.length, 'missing timing or command for ' + row.key);
    const job = full.jobs[i];
    if (!first.has(work)) first.set(work, {
      start:read(path.join(work,'start.json')), seal:digest(path.join(work,'seal.json'))
    });
    const {start, seal} = first.get(work);
    const evidence = inputPaths(job).map(key => {
      const value = start.files[key];
      assert(value, 'missing input ' + key);
      if (Object.hasOwn(inputs, key)) assert.equal(inputs[key], value, 'conflicting evidence');
      inputs[key] = value;
      return [key, value];
    });
    const origin = receipt.shared || {number:receipt.number, source:work, seal};
    assert(!row.signal && Number.isInteger(row.code), 'incomplete job ' + row.key);
    const normalized = receipt.command || command(job, {...options,out:work}, row.command);
    rows.push({
      owner, variant, round, stage:row.stage, key:row.key, status:row.status, code:row.code,
      ids:job.ids, involved:job.ids.filter(id=>active.has(id)), shared:Boolean(receipt.shared),
      seconds:row.seconds, cpuSeconds:row.cpu.seconds, userSeconds:row.cpu.userSeconds,
      systemSeconds:row.cpu.systemSeconds, command:sha([job, normalized]), input:sha(evidence),
      output:sha(receipt.output), subject:spec.identity.sources, runtime:spec.identity.environment,
      execution:sha(origin), result:receipt.result
    });
  }
  return {rows, inputs, stages:options.stages, identity:spec.identity, ids:impact.ids};
}

function measurements(config, base) {
  const rows = [], versions = new Map(), inputs = new Map(), scopes = new Map();
  const {rounds, stages, owners} = config;
  assert(Array.isArray(owners) && owners.length && owners.length === new Set(owners).size);
  assert(Number.isSafeInteger(rounds) && rounds >= 3);
  for (const info of config.runs) {
    const {owner, variant, round, paths} = info;
    assert(owners.includes(owner));
    const seen = [];
    for (const item of paths) {
      const result = checkedFolder(path.resolve(base,item), owner, variant, round);
      seen.push(...result.stages);
      if (versions.has(variant)) assert.deepEqual(versions.get(variant), result.identity, 'source or runtime changed');
      versions.set(variant, result.identity);
      if (scopes.has(owner)) assert.deepEqual(result.ids, scopes.get(owner), 'different involved replays');
      scopes.set(owner, result.ids);
      for (const [file, digest] of Object.entries(result.inputs)) {
        if (inputs.has(file)) assert.equal(inputs.get(file), digest, 'different paired input: '+file);
        inputs.set(file, digest);
      }
      rows.push(...result.rows);
    }
    assert.deepEqual(seen.sort(), [...stages].sort(), 'missing or duplicate stages');
  }
  assert.deepEqual([...scopes.keys()].sort(), [...owners].sort(), 'missing owner');
  assert.equal(versions.get('before').environment, versions.get('current').environment, 'different paired environment');
  return rows;
}

function main() {
  const arg = {type:'string'};
  const {values:{input,out}} = parseArgs({options:{input:arg,out:arg}});
  assert(input && out, 'pass --input configuration.json --out NEW_DIRECTORY');
  const config = read(input), rows = measurements(config, path.dirname(path.resolve(input)));
  const report = calibrate(rows, config.stages, config.rounds);
  fs.mkdirSync(out, {recursive:false});
  write(path.join(out,'summary.json'), report);
  const text = rows.map(row => JSON.stringify(row)).join('\n')+'\n';
  fs.writeFileSync(path.join(out,'jobs.jsonl.gz'), gzipSync(text,{level:9}), {flag:'wx'});
  const failed = rows.filter(row => row.status !== 'passed');
  console.log('Measured', rows.length, 'owner jobs, including', failed.length, 'assertion failures');
  if (failed.length) process.exitCode = 1;
}
if (require.main === module) main();
module.exports = {checkedFolder, measurements};
