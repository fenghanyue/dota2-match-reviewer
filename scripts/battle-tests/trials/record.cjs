#!/usr/bin/env node
// Original runner arguments plus an optional round and disjoint execution
// batches. Run with --prepare, then --plan-dir DIR --jobs 1-10,13, then
// --plan-dir DIR --merge. Without --prepare, run all jobs and merge.
'use strict';
const path = require('node:path');
const assert = require('node:assert/strict');
const {parseArgs} = require('node:util');
const {parse} = require('../../run-battle-tests.cjs');
const {prepare, open, selection, pending, execute, merge} = require('./batches.cjs');

function main(args) {
  if (args.includes('--plan-dir')) {
    const string = {type:'string'}, flag = {type:'boolean'};
    const {values:v} = parseArgs({args, options:{
      'plan-dir':string, jobs:string, ready:flag, pending:flag, merge:flag, reuse:string, verify:flag, interrupted:string, limit:string, realtime:flag, 'exclude-realtime':flag
    }});
    assert.equal([v.jobs, v.ready, v.pending, v.merge, v.reuse, v.verify, v.interrupted, v.realtime].filter(Boolean).length, 1,
      'choose --jobs, --ready, --pending, --merge, --reuse, --interrupted or --verify');
    assert(!v.limit || (v.ready && /^[1-9]\d*$/.test(v.limit)), 'use --limit N together with --ready');
    assert(!v['exclude-realtime'] || v.ready, 'use --exclude-realtime with --ready');
    const state = open(path.resolve(v['plan-dir']));
    if (v.realtime) {
      const status = pending(state);
      return console.log(JSON.stringify(state.full.jobs.flatMap((job, i) => job.realtime ? [{
        number:i+1, key:job.key, ids:job.ids, ...job.realtime,
        status:Object.keys(status).find(key => status[key].includes(i+1))
      }] : []), null, 2));
    }
    if (v.interrupted) return require('./recovery.cjs').archive(state, Number(v.interrupted));
    if (v.reuse) return require('./reuse.cjs').reuse(state, path.resolve(v.reuse));
    if (v.verify) {
      require('./reuse.cjs').published(state);
      return console.log('Verified', state.full.jobs.length, 'jobs');
    }
    if (v.pending) return console.log(JSON.stringify(pending(state)));
    if (v.merge) return merge(state);
    const numbers = v.ready ? pending(state).ready
      .filter(n => !v['exclude-realtime'] || !state.full.jobs[n - 1].realtime).slice(0, v.limit ? Number(v.limit) : undefined) :
      selection(v.jobs, state.full.jobs.length);
    if (!numbers.length) return console.log('No unclaimed jobs with complete inputs.');
    return execute(state, numbers);
  }
  const remaining = [], seen = new Set();
  let round = 1, prepareOnly = false;
  for (let i = 0; i < args.length; i++) {
    const key = args[i];
    if (!['--round','--prepare'].includes(key)) {
      remaining.push(key);
      continue;
    }
    assert(!seen.has(key), 'duplicate ' + key);
    seen.add(key);
    if (key === '--round') round = Number(args[++i]);
    else prepareOnly = true;
  }
  const options = parse(remaining);
  if (!options) return;
  prepare(options, round);
  if (prepareOnly) return;
  const state = open(options.out);
  execute(state, selection('all', state.full.jobs.length));
  return merge(state);
}

if (require.main === module) {
  const result = main(process.argv.slice(2));
  if (result?.failed || result?.missing) process.exitCode = result.failed ? 1 : 2;
}
module.exports = {main};
