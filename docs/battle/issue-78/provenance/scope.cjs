#!/usr/bin/env node
// Tie every sample in the incremental selection to an executed job in each
// measured round. A retained grouped assertion may involve additional games.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {gunzipSync} = require('node:zlib');
const {parseArgs} = require('node:util');

const header = ['来源','比赛','范围','阵容','原始证据','仅诊断','阵容外依据','专项声明',
  '实录任务','原始取证任务','页面任务','附加输入归属'];
const stages = ['real','raw','page'];
function index(text) {
  assert(text.endsWith('\n'));
  const [titles, ...rows] = text.slice(0,-1).split('\n').map(line => line.split('\t'));
  assert.deepEqual(titles, header);
  const owners = new Map();
  for (const row of rows) {
    assert.equal(row.length, header.length);
    const [owner, id, scope, roster, evidence, diagnostic, reason, declaration, ...values] = row;
    assert.match(id,/^\d{10}$/);
    assert.match(owner,/^[a-z0-9_]+$/);
    for (const flag of [roster,evidence,diagnostic]) assert(flag === '0' || flag === '1');
    assert(['直接','声明','附加','未选'].includes(scope));
    if (+roster) assert(+evidence && !+diagnostic);
    if (+evidence && !+diagnostic) assert.equal(scope, '直接');
    assert.equal(Boolean(+diagnostic), reason.startsWith('unassigned:'));
    if (+diagnostic) assert(+evidence && !+roster && scope !== '直接');
    assert.equal(scope === '声明', declaration !== '-');
    const keys = values.pop();
    assert(values.every(count => /^(0|[1-9]\d*)$/.test(count)));
    if (!owners.has(owner)) owners.set(owner, new Map());
    const samples = owners.get(owner);
    assert(!samples.has(id), 'duplicate sample ' + id);
    samples.set(id, {
      direct:scope === '直接', roster:+roster, diagnostic:+diagnostic, declared:scope === '声明',
      active:scope !== '未选', counts:values.map(Number), keys:keys === '-' ? [] : keys.split(',').sort()
    });
  }
  assert(owners.size > 0);
  return owners;
}

function checkRound(samples, jobs) {
  const seen = new Set(), hits = new Map();
  const jobCounts = stages.map(() => 0);
  for (const row of jobs) {
    const slot = stages.indexOf(row.stage);
    assert(slot >= 0 && !seen.has(row.key), row.key);
    assert(['passed','failed'].includes(row.status), row.key);
    seen.add(row.key);
    jobCounts[slot]++;
    assert.equal(row.ids.length, new Set(row.ids).size);
    assert.deepEqual(row.involved, row.ids.filter(id => samples.get(id)?.direct));
    for (const id of row.ids) {
      const sample = samples.get(id);
      assert(sample?.active, 'unselected input ' + id);
      if (!hits.has(id)) hits.set(id, {counts:stages.map(() => 0), keys:[]});
      const hit = hits.get(id);
      hit.counts[slot]++;
      if (!sample.direct) hit.keys.push(row.key);
    }
  }
  assert(jobCounts.every(n => n > 0));
  for (const [id, entry] of samples) {
    assert.equal(hits.has(id), entry.active, id);
    assert.deepEqual(hits.get(id)?.counts || stages.map(() => 0), entry.counts, id);
    assert.deepEqual(hits.get(id)?.keys.sort() || [], entry.keys, id);
  }
  return jobCounts;
}

function reconcile(tables, jobs) {
  const groups = new Map();
  for (const job of jobs) {
    const name = [job.variant, job.owner, job.round].join('/');
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(job);
  }
  const lines = [['版本','来源','总比赛数','阵容','阵容外直接','仅诊断','专项声明','整组附加',
    '实际使用','未选','每轮实录任务','每轮原始取证任务','每轮页面任务']];
  const owners = [...tables.before.keys()].sort();
  const all = [...tables.before.get(owners[0]).keys()].sort();
  const recorded = new Map();
  for (const [variant, table] of Object.entries(tables)) {
    assert.deepEqual([...table.keys()].sort(), owners);
    for (const owner of owners) {
      const samples = table.get(owner);
      assert.deepEqual([...samples.keys()].sort(), all);
      const legs = [];
      for (let n = 1; n <= 3; n++) {
        const name = [variant, owner, n].join('/');
        assert(groups.has(name), name);
        legs.push(checkRound(samples, groups.get(name)));
        groups.delete(name);
      }
      assert.deepEqual(legs[0], legs[1]);
      assert.deepEqual(legs[0], legs[2]);
      const ids = [...samples].filter(([,s]) => s.direct).map(([id]) => id).sort();
      if (!recorded.has(owner)) recorded.set(owner, ids);
      assert.deepEqual(ids, recorded.get(owner), owner);
      const count = predicate => [...samples.values()].filter(predicate).length;
      lines.push([variant, owner, all.length, count(s=>s.roster), count(s=>!s.roster && s.direct),
        count(s=>s.diagnostic), count(s=>s.declared), count(s=>s.active && !s.direct && !s.declared),
        count(s=>s.active), count(s=>!s.active), ...legs[0]]);
    }
  }
  assert.equal(groups.size, 0);
  return lines.map(fields => fields.join('\t') + '\n').join('');
}

if (require.main === module) {
  const file = {type:'string'};
  const {values:v} = parseArgs({options:{before:file,current:file,jobs:file}});
  const input = file => index(fs.readFileSync(file, 'utf8'));
  const jobs = gunzipSync(fs.readFileSync(v.jobs)).toString('utf8').trimEnd().split('\n').map(line => JSON.parse(line));
  process.stdout.write(reconcile({before:input(v.before),current:input(v.current)}, jobs));
}
module.exports = {header, index, checkRound, reconcile};
