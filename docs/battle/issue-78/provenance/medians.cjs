#!/usr/bin/env node
// A table in the PR should be reproducible using only its published receipts.
'use strict';
const assert = require('node:assert/strict');
const {sha} = require('../../../../scripts/battle-tests/trials/identity.cjs');
const {calibrate} = require('../../../../scripts/battle-tests/trials/rollup.cjs');

const stages = ['real', 'raw', 'page'];
const owners = ['ringmaster', 'sniper'];

function build(jobs, archive, summary) {
  assert.equal(archive.ownerJobs, sha(jobs), 'job archive changed');
  assert.equal(archive.summary, sha(summary), 'summary changed');
  const versions = new Map(), environments = new Set();
  for (const job of jobs) {
    for (const field of ['subject','runtime','input','command','output','result','execution']) {
      assert.match(job[field], /^[a-f0-9]{64}$/, field);
    }
    assert.ok(owners.includes(job.owner));
    assert.equal(job.status, job.code === 0 ? 'passed' : 'failed');
    assert.ok(Number.isInteger(job.code) && job.code >= 0);
    assert.equal(typeof job.shared, 'boolean');
    for (const field of ['userSeconds', 'systemSeconds']) {
      assert.ok(Number.isFinite(job[field]) && job[field] >= 0, field);
    }
    assert.equal(job.userSeconds + job.systemSeconds, job.cpuSeconds);
    if (!versions.has(job.variant)) versions.set(job.variant, job.subject);
    assert.equal(job.subject, versions.get(job.variant), 'mixed source revisions');
    environments.add(job.runtime);
  }
  assert.equal(environments.size, 1, 'mixed runtimes');
  assert.equal(new Set(versions.values()).size, 2, 'two source revisions required');
  assert.deepEqual(summary, calibrate(jobs, stages, 3), 'measured totals or medians changed');
  assert.equal(summary.medians.length, owners.length * 2 * (stages.length + 1));
  const columns = ['owner', 'variant', 'stage', 'jobs', 'involved', 'additional',
    'failed1', 'failed2', 'failed3', 'wall1', 'wall2', 'wall3', 'medianWall',
    'cpu1', 'cpu2', 'cpu3', 'medianCpu'];
  const rows = [columns];
  for (const m of summary.medians) {
    const {owner, variant, stage} = m;
    const series = summary.views.filter(r => r.owner === owner && r.variant === variant && r.stage === stage);
    assert.deepEqual(series.map(r => r.round), [1,2,3]);
    const values = [owner, variant, stage, m.jobs, m.involved, m.additional, ...series.map(r => r.failed)];
    for (const [name, center] of [['seconds', m.medianJobSeconds], ['cpuSeconds', m.medianCpuSeconds]]) {
      const rounds = series.map(r => r[name]);
      assert.equal([...rounds].sort((a,b) => a-b)[1], center);
      values.push(...[...rounds, center].map(n => n.toFixed(6)));
    }
    assert.equal(columns.length, values.length);
    rows.push(values);
  }
  return rows.map(row => row.join('\t') + '\n').join('');
}

function main() {
  const fs = require('node:fs');
  const {gunzipSync} = require('node:zlib');
  const {parseArgs} = require('node:util');
  const file = {type:'string'};
  const {values} = parseArgs({options:{
    jobs:file, report:file, summary:file, table:file, write:{type:'boolean'}
  }});
  for (const name of ['jobs','report','summary','table']) assert.ok(values[name], 'missing --' + name);
  const jobs = gunzipSync(fs.readFileSync(values.jobs)).toString().trimEnd().split('\n').map(line => JSON.parse(line));
  const read = name => JSON.parse(fs.readFileSync(values[name], 'utf8'));
  const text = build(jobs, read('report'), read('summary'));
  if (values.write) fs.writeFileSync(values.table, text, {flag:'wx'});
  else assert.equal(fs.readFileSync(values.table, 'utf8'), text);
  console.log('PASS', jobs.length, 'job receipts,', text.trimEnd().split('\n').length - 1, 'median rows');
}

if (require.main === module) main();
module.exports = {build};
