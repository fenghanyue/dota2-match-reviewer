// Each plan is immutable. A job number is an ordinal in that plan, not an
// offset in the most recent filtered list. Exclusive claims also prevent
// accidental duplicate work across independent worker processes.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {digest} = require('../inputs.cjs');
const {read, write, sha, subject, inputs, inputPaths, locate} = require('./identity.cjs');
const {receipt, verifyPart, summarize} = require('./results.cjs');
const {catalog} = require('../catalog.cjs');
const {plan} = require('../plan.cjs');
const {run} = require('../execute.cjs');

function selection(text, count) {
  if (text === 'all') return Array.from({length:count}, (_, i) => i + 1);
  const seen = new Set();
  for (const token of text.split(',')) {
    assert.match(token, /^[1-9]\d*(?:-[1-9]\d*)?$/, 'supply one-based numbers and inclusive ranges');
    const [first, last = first] = token.split('-').map(Number);
    assert(first <= last && last <= count, 'invalid job range ' + token);
    for (let number = first; number <= last; number++) {
      assert(!seen.has(number), 'duplicate job ' + number);
      seen.add(number);
    }
  }
  return [...seen].sort((a,b) => a - b);
}

function prepare(options, round) {
  assert(options.out && !options.list && !options.plan);
  assert(options.stages.every(s => ['real','raw','page'].includes(s)), 'only real, raw and page jobs');
  assert(Number.isSafeInteger(round) && round > 0);
  const full = {...plan(catalog(options), options), options};
  for (const job of full.jobs) if (job.when?.keys) {
    for (const id of job.ids) assert(fs.existsSync(path.join(options.replays, id + '.json')),
      'wait for source JSON before locking conditional jobs: ' + id);
  }
  const dir = options.out;
  fs.mkdirSync(dir, {recursive:true});
  assert(!fs.readdirSync(dir).length, 'nonempty output ' + dir);
  const {files, identity, environment} = subject(options);
  const locked = path.join(dir, 'trial');
  fs.mkdirSync(locked);
  for (const name of ['claims','parts']) fs.mkdirSync(path.join(locked, name));
  write(path.join(dir, 'plan.json'), full);
  write(path.join(locked, 'sources.json'), files);
  const spec = {
    round, identity, environment, plan:digest(path.join(dir, 'plan.json')),
    prepared:new Date().toISOString(), recorder:require('./identity.cjs').tree(__dirname)
  };
  write(path.join(locked, 'context.json'), spec);
  console.log('Prepared', full.jobs.length, 'jobs for round', round, 'under', dir);
}

function open(dir) {
  const locked = path.join(dir, 'trial');
  const spec = read(path.join(locked, 'context.json'));
  assert.equal(spec.plan, digest(path.join(dir, 'plan.json')), 'plan changed');
  const full = read(path.join(dir, 'plan.json'));
  assert.equal(full.options.out, dir, 'moved plan directory');
  assert(Number.isSafeInteger(spec.round) && spec.round > 0);
  assert.equal(sha(read(path.join(locked, 'sources.json'))), spec.identity.sources, 'source manifest changed');
  assert.equal(sha(spec.environment.conditions), spec.identity.environment, 'environment manifest changed');
  return {dir, locked, spec, full};
}

function verifySubject(state) {
  const {environment, identity} = subject(state.full.options);
  assert.deepEqual(identity, state.spec.identity, 'source or runtime changed since preparation');
  return environment;
}

function claimPath(state, number) {
  return path.join(state.locked, 'claims', String(number));
}

function pending(state) {
  const {jobs, options} = state.full;
  const ready = [], waiting = [], claimed = [];
  for (const [i, job] of jobs.entries()) {
    const number = i + 1;
    if (fs.existsSync(claimPath(state, number))) claimed.push(number);
    else if (inputPaths(job).every(key => fs.existsSync(locate(key, options)))) ready.push(number);
    else waiting.push(number);
  }
  return {ready, waiting, claimed};
}

function reserve(state, numbers) {
  assert(numbers.length, 'empty selection');
  for (const number of numbers) {
    assert(!fs.existsSync(claimPath(state, number)), 'already claimed job ' + number);
  }
  const name = [numbers[0], numbers.at(-1), sha(numbers).slice(0, 12)].join('-');
  const dir = path.join(state.locked, 'parts', name);
  const claimed = [];
  try {
    for (const number of numbers) {
      fs.writeFileSync(claimPath(state, number), name, {flag:'wx'});
      claimed.push(number);
    }
    fs.mkdirSync(dir);
    require('./recovery.cjs').own(dir, numbers);
  } catch (error) {
    // Nothing has run yet. Release just the claims made by this attempt.
    for (const number of claimed) fs.unlinkSync(claimPath(state, number));
    throw error;
  }
  return dir;
}

function execute(state, numbers) {
  const environment = verifySubject(state);
  const {full, spec} = state;
  const jobs = numbers.map(number => full.jobs[number - 1]);
  const files = inputs(jobs, full.options);
  const dir = reserve(state, numbers);
  const start = {
    round:spec.round, identity:spec.identity, plan:spec.plan, environment, files, numbers,
    started:new Date().toISOString(), recorder:require('./identity.cjs').tree(__dirname)
  };
  const part = {...full, jobs, options:{...full.options, out:dir}};
  write(path.join(dir, 'start.json'), start);
  write(path.join(dir, 'plan.json'), part);
  const summary = run(part, part.options, catalog(part.options));
  assert.deepEqual(inputs(jobs, full.options), files, 'inputs changed during run');
  verifySubject(state);
  write(path.join(dir, 'seal.json'), receipt(dir, start, part, summary));
  console.log('Saved', numbers.length, 'job receipts in', dir);
  return summary;
}

function inspected(state) {
  const {locked, spec, full} = state;
  const result = new Map(), files = {};
  for (const name of fs.readdirSync(path.join(locked, 'parts')).sort()) {
    const dir = path.join(locked, 'parts', name);
    const {start, plan, rows, manifest} = verifyPart(dir);
    assert.deepEqual([start.round, start.identity, start.plan], [spec.round, spec.identity, spec.plan]);
    assert.deepEqual(start.environment.conditions, spec.environment.conditions);
    assert.deepEqual(plan.options, {...full.options, out:dir});
    assert.deepEqual(start.numbers, selection(start.numbers.join(','), full.jobs.length));
    assert.equal(plan.jobs.length, start.numbers.length);
    for (const [key, value] of Object.entries(start.files)) {
      if (Object.hasOwn(files, key)) assert.equal(files[key], value, 'different batch inputs ' + key);
      files[key] = value;
    }
    for (const [i, number] of start.numbers.entries()) {
      assert.equal(fs.readFileSync(claimPath(state, number), 'utf8'), name, 'ownership changed');
      assert(!result.has(number), 'duplicate result ' + number);
      assert.deepEqual(plan.jobs[i], full.jobs[number - 1]);
      result.set(number, {dir, row:rows[i], receipt:manifest.jobs[i]});
    }
  }
  assert.equal(result.size, full.jobs.length, 'incomplete coverage');
  assert.equal(fs.readdirSync(path.join(locked, 'claims')).length, full.jobs.length);
  assert.deepEqual(files, inputs(full.jobs, full.options), 'different inputs at merge');
  return full.jobs.map((_,i) => result.get(i + 1));
}

function expose(target, item) {
  const source = path.join(item.dir, item.row.key);
  fs.mkdirSync(path.join(target, item.row.key), {recursive:true});
  for (const [name, hash] of Object.entries(item.receipt.output)) {
    const file = path.join(target, item.row.key, name);
    fs.mkdirSync(path.dirname(file), {recursive:true});
    if (fs.existsSync(file)) assert.equal(digest(file), hash, 'conflicting publication ' + file);
    else fs.linkSync(path.join(source, name), file);
  }
}

function totals(parts) {
  const summary = summarize(parts.map(item => item.row));
  const direct = parts.filter(item => !item.receipt.shared);
  if (direct.length < parts.length) {
    summary.execution = direct.length ? summarize(direct.map(item => item.row)) :
      {jobs:0, seconds:0, cpu:{complete:true, seconds:0}};
    summary.shared = summarize(parts.filter(item => item.receipt.shared).map(item => item.row));
  }
  return summary;
}

function merge(state) {
  assert(!fs.existsSync(path.join(state.dir, 'summary.json')), 'already merged');
  verifySubject(state);
  const parts = inspected(state);
  const rows = parts.map(item => item.row), summary = totals(parts);
  for (const part of parts) expose(state.dir, part);
  const text = rows.map(row => JSON.stringify(row)).join('\n') + '\n';
  const results = path.join(state.dir, 'results.ndjson');
  if (fs.existsSync(results)) assert.equal(fs.readFileSync(results, 'utf8'), text);
  else fs.writeFileSync(results, text, {flag:'wx'});
  write(path.join(state.dir, 'summary.json'), summary);
  console.log('Merged', rows.length, 'jobs in original order', JSON.stringify(summary.stages));
  return summary;
}

module.exports = {selection, prepare, open, verifySubject, pending, reserve, execute, inspected, totals, merge};
