#!/usr/bin/env node
// Print all recordings, including those left out, so that the effect of a
// one-source change is auditable without reading thousands of job logs.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {parseArgs} = require('node:util');
const {catalog, fixture} = require('../../../scripts/battle-tests/catalog.cjs');
const {parse} = require('../../../scripts/run-battle-tests.cjs');
const {plan} = require('../../../scripts/battle-tests/plan.cjs');
const ledger = require('../../../scripts/battle-tests/ledger.cjs');

const stages = ['real', 'raw', 'page'];

function details(owner, samples, {impact, jobs}) {
  assert(!impact.full, 'unknown impact, full regression required: ' + impact.reason);
  assert.deepEqual(impact.owners, [owner]);
  const ids = new Set(impact.ids);
  const changed = new Set(impact.changed);
  const index = new Map(samples.map(row => [row[0], []]));
  assert.equal(samples.length, index.size);
  assert.equal(jobs.length, new Set(jobs.map(job => job.key)).size);
  const extra = {};
  for (const job of jobs) {
    assert(stages.includes(job.stage));
    assert.equal(job.ids.length, new Set(job.ids).size);
    for (const id of job.ids) {
      assert(index.has(id), 'unknown recording ' + id);
      index.get(id).push(job);
      if (!ids.has(id)) (extra[id] ||= []).push(job.key);
    }
  }
  assert.deepEqual(extra, impact.groupInputs || {}, 'incorrect additional recording list');
  let direct = 0;
  const rows = samples.map(([id, , recorded, , lineup, reasons, , excluded]) => {
    const present = lineup.split(',').includes(owner);
    const found = recorded.split(',').includes(owner);
    const diagnostic = excluded.split(',').includes(owner);
    const declared = impact.evidence?.[id];
    const live = ids.has(id);
    assert(!present || found);
    assert(!diagnostic || (found && !present));
    if (found && !diagnostic) assert(live, 'lost direct test ' + id);
    if (live) {
      ++direct;
      assert(found && !diagnostic || changed.has(id), 'no dependency ' + id);
    }
    const all = index.get(id);
    if (declared) assert(!live && all.some(job => job.replayEvidence || job.samples === 'traces'),
      'lost declaration ' + id);
    const scope = live ? '直接' : declared ? '声明' : all.length ? '附加' : '未选';
    const stagesWithCounts = stages.map(stage => all.filter(job => job.stage === stage).length);
    const reason = reasons.split(',').find(cell => cell.startsWith(owner + '='));
    if (diagnostic) assert(reason && reason.startsWith(owner + '=unassigned:'));
    return [owner, id, scope, +present, +found, +diagnostic, reason?.slice(owner.length+1) || '-',
      declared || '-', ...stagesWithCounts, extra[id]?.join(',') || '-'];
  });
  assert.equal(direct, ids.size);
  return rows;
}

function inspect(owner, options, samples) {
  const registry = catalog(options);
  const folder = registry.owners.get(owner)?.owner;
  assert(folder, 'unknown source ' + owner);
  const file = ['index.js', 'inventory.cjs', 'test.cjs', 'status.js', 'view.js']
    .map(f => path.join(folder, f)).find(f => fs.existsSync(f));
  assert(file, 'choose a source with a private test or player file');
  const direct = plan(registry, {...options, owners:[owner]});
  const changed = plan(registry, {...options, changed:[file]});
  assert.deepEqual(changed, direct, 'different job list for ' + file);
  return details(owner, samples, direct);
}

function selfTest() {
  const samples = [
    ['1','','actor','','actor','','',''],
    ['2','','actor','','other','actor=unassigned:token','','actor'],
    ['3','','other','','other','','','']
  ];
  const request = {
    jobs:[{stage:'real', key:'a', ids:['1','2']}],
    impact:{owners:['actor'], ids:['1'], changed:[], groupInputs:{2:['a']}}
  };
  const check = data => details('actor', samples, data);
  const rows = check(request);
  assert.deepEqual(rows.map(r => r[2]), ['直接','附加','未选']);
  assert.equal(rows[1][6], 'unassigned:token');
  const explicit = structuredClone(request);
  explicit.impact.evidence = {2:'actor/trace.cjs'};
  assert.throws(() => check(explicit), /lost declaration/);
  explicit.jobs[0].replayEvidence = true;
  assert.equal(check(explicit)[1][2], '声明');
  for (const damage of [
    v => { v.impact.ids = []; }, v => { v.impact.groupInputs = {}; },
    v => { v.impact.owners = ['unregistered']; }, v => { v.impact.full = true; },
    v => { v.jobs[0].ids.pop(); }, v => { v.jobs[0].ids.push('1'); },
    v => { v.jobs[0].ids[0] = '4'; }, v => { v.jobs.push(v.jobs[0]); }
  ]) {
    const invalid = structuredClone(request);
    damage(invalid);
    assert.throws(() => check(invalid), assert.AssertionError);
  }
  console.log('PASS individual coverage, diagnostic, complete group and nine broken plans');
}

function main(args) {
  const string = {type:'string'};
  const {values:v} = parseArgs({args, options:{owner:{...string, multiple:true},
    replays:string, 'baseline-root':string, 'self-test':{type:'boolean'}}});
  if (v['self-test']) return selfTest();
  const owners = [...new Set(v.owner)];
  assert(owners.length, 'pass --owner ID');
  const table = ledger.read(fixture('dependencies.tsv'));
  const samples = table.slice(0, -1).split('\n').slice(1).map(line => line.split('\t'));
  const dir = v.replays || fs.mkdtempSync(path.join(os.tmpdir(), 'battle-selection-'));
  try {
    assert(fs.statSync(dir).isDirectory());
    const base = v['baseline-root'];
    const options = parse(['--plan', '--replays', dir, ...stages.flatMap(s => ['--stage',s]),
      ...base ? ['--legacy-suite', '--root', base] : []]);
    const rows = [['来源','比赛','范围','阵容','原始证据','仅诊断','阵容外依据','专项声明',
      '实录任务','原始取证任务','页面任务','附加输入归属']];
    for (const owner of owners) rows.push(...inspect(owner, options, samples));
    process.stdout.write(rows.map(r => r.join('\t') + '\n').join(''));
  } finally {
    if (!v.replays) fs.rmdirSync(dir);
  }
}
if (require.main === module) main(process.argv.slice(2));
module.exports = {details};
