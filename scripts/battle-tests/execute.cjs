'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const assert = require('node:assert/strict');
const {meter} = require('./cpu.cjs');
const {withCache} = require('./build-cache.cjs');
const {pairInputs} = require('./pairs.cjs');
const {stageInputs, digest, checkIdentity} = require('./inputs.cjs');

function execute(test, options, catalog, cache) {
  const out = path.join(options.out, test.key);
  fs.mkdirSync(out);
  const tmp = fs.mkdtempSync(path.join(out, 'work-'));
  try {
    const stage = test.pair ? pairInputs : stageInputs;
    const task = stage(test, options, catalog, tmp, out);
    if (task.missing.length) return {status: 'missing', missing: task.missing};
    if (test.stage === 'bytes' && !test.pair) {
      assert.equal(test.ids.length, 1, 'compare one export at a time');
      checkIdentity(task.original, test.ids[0]);
      if (test.script === 'byte-comparison') {
        const before = digest(task.original), after = digest(task.current);
        return {status: before === after ? 'passed' : 'failed', before, after};
      }
      // A source can establish the precise expected difference. Always
      // retain the ordinary comparison as a separate, strict result.
      task.args = [task.original, task.current];
      task.legacyMissing = [];
    }
    const script = path.resolve(options.root, test.script);
    assert(script.startsWith(options.root + path.sep), 'script must be in selected checkout');
    if (!fs.existsSync(script)) return {status: 'missing', missing: [script]};
    const command = test.command || 'node';
    const invocation = command === 'node' ? [process.execPath, '--expose-gc', script] : [command, script];
    const args = invocation.slice(1).concat(task.args);
    const env = {...process.env, ...(command === 'bash' ? cache : {})};
    // An outer player smoke run must never narrow the recorded suite.
    delete env.PLAYER_TEST_OWNERS;
    if (test.stage === 'page') {
      // Keep the complete production-page route even if a local shell is
      // configured for single-shot previews.
      for (const key of ['MATCH58', 'BASELINE58', 'STILL_ONLY', 'IO_SHOTS', 'IO_SPIRIT_DIR']) delete env[key];
      const chrome = env.CHROME_BIN || env.CHROMIUM_PATH || env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
      if (chrome) env.CHROME_BIN = env.CHROMIUM_PATH = chrome;
    }
    Object.assign(env, test.env || {});
    const stdout = fs.openSync(path.join(out, 'stdout.log'), 'wx');
    const stderr = fs.openSync(path.join(out, 'stderr.log'), 'wx');
    let result;
    try {
      result = spawnSync(invocation[0], args, {cwd: options.root, env, stdio: ['ignore', stdout, stderr]});
    } finally {
      fs.closeSync(stdout);
      fs.closeSync(stderr);
    }
    const status = result.status !== 0 ? 'failed' : task.legacyMissing.length ? 'missing' : 'passed';
    return {status, missing: task.legacyMissing, command: [invocation[0], ...args], code: result.status,
      signal: result.signal, error: result.error?.message};
  } finally {
    fs.rmSync(tmp, {force: true, recursive: true});
  }
}

function run(plan, options, catalog) {
  const start = cache => runJobs(plan, options, catalog, cache);
  return plan.jobs.some(test => test.command === 'bash') ? withCache(options.out, start) : start({});
}

function runJobs(plan, options, catalog, cache) {
  const results = path.join(options.out, 'results.ndjson');
  const summary = {jobs: plan.jobs.length, passed: 0, failed: 0, missing: 0, stages: {}, issues: []};
  const cpu = meter();
  const suite = cpu(), started = performance.now();
  for (const [index, test] of plan.jobs.entries()) {
    const read = cpu(), start = performance.now();
    let outcome;
    try {
      outcome = execute(test, options, catalog, cache);
    } catch (error) {
      outcome = {status: 'failed', error: error.stack};
    }
    const seconds = (performance.now() - start) / 1000;
    const row = {key: test.key, stage: test.stage, ids: test.ids, seconds, cpu: read(), ...outcome};
    fs.appendFileSync(results, JSON.stringify(row) + '\n');
    summary[row.status]++;
    const stage = summary.stages[row.stage] ??= {passed: 0, failed: 0, missing: 0, seconds: 0};
    stage[row.status]++;
    stage.seconds += seconds;
    if (row.status !== 'passed') summary.issues.push(row.key);
    console.log(index + 1 + '/' + summary.jobs, row.status, row.key, seconds.toFixed(3) + 's');
  }
  summary.seconds = (performance.now() - started) / 1000;
  summary.cpu = suite();
  fs.writeFileSync(path.join(options.out, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
  console.log(JSON.stringify(summary.stages));
  return summary;
}
module.exports = {run, execute};
