// Read the real runner's receipts. Validate the launch arguments before any
// successful row can count toward either a completed run or the same-round pool.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {digest} = require('../inputs.cjs');
const {read, sha, tree, fingerprint, inputPaths} = require('./identity.cjs');

function command(job, options, actual) {
  const out = path.join(options.out, job.key);
  const prefix = out + path.sep + 'work-';
  const scratch = actual.find(arg => arg.startsWith(prefix));
  const tmp = scratch ? scratch.slice(0, prefix.length + 6) : '';
  const files = job.ids.map(id => path.join(options.replays, id + '.json'));
  const args = job.command && job.command !== 'node' ? [job.command] : [process.execPath, '--expose-gc'];
  const old = job.legacy ? path.join(options.legacy, job.legacy) : '';
  const vars = {
    root:options.root, out, file:files[0], dir:path.join(tmp, 'replays'), raw:path.join(tmp, 'raw'), old
  };
  if (job.old.length) vars.oldfile = path.join(old, job.old[0] + '.json');
  if (job.stream) vars[job.stream] = path.join(vars.raw, job.ids.at(-1) + '.' + job.extension);
  for (const stream of job.streams || []) vars[stream] = path.join(vars.raw, stream);
  args.push(path.resolve(options.root, job.script));
  for (const token of job.args || []) {
    if (token === '{files}') args.push(...files);
    else args.push(token.replace(/\{([\w-]+)\}/g, (_, name) => {
      assert.equal(typeof vars[name], 'string', 'unrecognized argument ' + name);
      return vars[name];
    }));
  }
  assert.deepEqual(actual, args, 'command changed ' + job.key);
  return args.map(arg => {
    if (tmp && arg.startsWith(tmp + path.sep)) return '{work}' + arg.slice(tmp.length);
    if (arg === out || arg.startsWith(out + path.sep)) return '{out}' + arg.slice(out.length);
    return arg;
  });
}

function summarize(rows) {
  const summary = {jobs:rows.length, passed:0, failed:0, missing:0, stages:{}, issues:[], seconds:0};
  const first = rows[0]?.cpu;
  const cpu = {complete:Boolean(first?.complete), ticksPerSecond:first?.ticksPerSecond ?? null};
  const fields = ['runnerUserUs','runnerSystemUs','childUserTicks','childSystemTicks','userSeconds','systemSeconds','seconds'];
  for (const name of fields) cpu[name] = 0;
  for (const row of rows) {
    assert(['passed','failed','missing'].includes(row.status));
    assert(Number.isFinite(row.seconds) && row.seconds >= 0);
    summary[row.status]++;
    if (row.status !== 'passed') summary.issues.push(row.key);
    const stage = summary.stages[row.stage] ||= {passed:0, failed:0, missing:0, seconds:0};
    stage[row.status]++;
    stage.seconds += row.seconds;
    summary.seconds += row.seconds;
    if (!row.cpu?.complete || row.cpu.ticksPerSecond !== cpu.ticksPerSecond) cpu.complete = false;
    if (cpu.complete) for (const name of fields) {
      assert(Number.isFinite(row.cpu[name]) && row.cpu[name] >= 0);
      cpu[name] += row.cpu[name];
    }
  }
  if (!cpu.complete) for (const name of fields) cpu[name] = null;
  return {...summary, cpu, timing:'sum of original job durations'};
}

function rowsOf(dir) {
  const lines = fs.readFileSync(path.join(dir, 'results.ndjson'), 'utf8').trim().split('\n');
  return lines.map(line => JSON.parse(line));
}

function receipt(dir, start, plan, result) {
  const {round, identity, files, numbers} = start;
  if (start.shared) assert.equal(start.shared.length, plan.jobs.length, 'incomplete shared metadata');
  const rows = rowsOf(dir);
  assert.equal(rows.length, plan.jobs.length, 'incomplete result set in ' + dir);
  const sums = summarize(rows);
  for (const key of ['jobs','passed','failed','missing','issues','stages']) assert.deepEqual(result[key], sums[key], key);
  const jobs = rows.map((row, i) => {
    const test = plan.jobs[i];
    assert.deepEqual([row.key, row.stage, row.ids], [test.key, test.stage, test.ids]);
    const key = fingerprint(test, round, identity, files);
    const output = tree(path.join(dir, row.key));
    const shared = start.shared?.[i];
    const options = shared ? {...plan.options, out:shared.source} : plan.options;
    let argv = null;
    if (row.status === 'passed') {
      assert.deepEqual([row.code,row.signal,row.missing],[0,null,[]]);
      assert(output['stdout.log'] && output['stderr.log'], 'missing output logs');
      assert(inputPaths(test).every(file => files[file]), 'missing job input');
      argv = command(test, options, row.command);
    }
    const bound = {key:row.key, fingerprint:key, command:argv, result:sha(row), output};
    if (shared) {
      const {number, ...original} = shared.original;
      assert(Number.isSafeInteger(number) && number > 0);
      assert(row.status === 'passed' && row.cpu?.complete, 'incomplete receipt cannot be shared');
      assert.match(shared.sourceSeal, /^[a-f0-9]{64}$/);
      assert.deepEqual(bound, original, 'different shared command, input, result or output');
      bound.shared = {number, source:shared.source, seal:shared.sourceSeal};
    }
    return {number:numbers[i], ...bound};
  });
  const hashes = {};
  for (const file of ['start.json','plan.json','results.ndjson','summary.json']) hashes[file] = digest(path.join(dir, file));
  return {jobs, hashes};
}

function verifyPart(dir) {
  const start = read(path.join(dir, 'start.json')), plan = read(path.join(dir, 'plan.json'));
  const summary = read(path.join(dir, 'summary.json'));
  const manifest = receipt(dir, start, plan, summary);
  assert.deepEqual(read(path.join(dir, 'seal.json')), manifest, 'modified batch ' + dir);
  return {start, plan, summary, rows:rowsOf(dir), manifest};
}
module.exports = {command, receipt, verifyPart, summarize, rowsOf};
