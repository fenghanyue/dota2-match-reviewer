// Wall duration is the sum of the original, ordered jobs. Track measured
// executions separately from the number of owners covered by those jobs.
'use strict';
const assert = require('node:assert/strict');
const {sha} = require('./identity.cjs');

function median(numbers) {
  assert(numbers.length >= 3 && numbers.every(value => Number.isFinite(value) && value >= 0));
  const sorted = [...numbers].sort((a,b) => a - b);
  const i = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[i] : (sorted[i-1] + sorted[i]) / 2;
}

function total(list, field) {
  return list.reduce((sum, item) => sum + item[field], 0);
}

function summarize(list) {
  assert(list.length, 'empty measurement group');
  const seen = new Set(), direct = new Set(), jobs = new Set(), failures = [];
  for (const row of list) {
    assert(!jobs.has(row.key), 'duplicate job ' + row.key);
    jobs.add(row.key);
    assert(['passed','failed'].includes(row.status), 'missing or unknown observation ' + row.key);
    if (row.status === 'failed') failures.push(row.key);
    for (const id of row.ids) seen.add(id);
    for (const id of row.involved) direct.add(id);
    for (const field of ['seconds','cpuSeconds']) assert(Number.isFinite(row[field]) && row[field] >= 0);
  }
  const additional = [...seen].filter(id => !direct.has(id)).sort();
  const inputs = list.map(row => [row.key, row.command, row.input]).sort();
  return {
    jobs:jobs.size, passed:jobs.size-failures.length, failed:failures.length,
    failures:failures.sort(), involved:[...direct].sort(), additional,
    shared:list.filter(row => row.shared).length, source:sha(inputs),
    seconds:total(list,'seconds'), cpuSeconds:total(list,'cpuSeconds')
  };
}

function distribution(rounds) {
  assert(rounds.length >= 3);
  assert.deepEqual(rounds.map(r => r.round).sort((a,b) => a-b), rounds.map((_,i) => i+1),
    'missing or duplicate rounds');
  for (const field of ['source','jobs','involved','additional']) for (const row of rounds) {
    assert.deepEqual(row[field], rounds[0][field], 'different selection or inputs: ' + field);
  }
  const passed = rounds.every(row => !row.failed);
  return {
    jobs:rounds[0].jobs, involved:rounds[0].involved.length, additional:rounds[0].additional.length,
    status:passed ? 'passed' : 'assertion failures retained',
    stableOutcomes:new Set(rounds.map(r => sha(r.failures))).size === 1,
    medianJobSeconds:median(rounds.map(r=>r.seconds)),
    medianCpuSeconds:median(rounds.map(r=>r.cpuSeconds))
  };
}

function uniqueExecutions(rows) {
  const observed = new Map();
  for (const row of rows) {
    const {execution, owner, shared, involved, ...cost} = row;
    const existing = observed.get(execution);
    if (existing) {
      assert.deepEqual(cost, existing.cost, 'receipt changed between owners or rounds');
      assert(!existing.owners.includes(owner), 'repeated execution for ' + owner);
      assert(shared || !existing.direct, 'two direct executions with the same receipt');
      existing.owners.push(owner);
      if (!shared) existing.direct = owner;
    } else observed.set(execution, {cost, owners:[owner], direct:shared ? null : owner});
  }
  return observed;
}

function calibrate(rows, stages, rounds) {
  const owners = [...new Set(rows.map(r => r.owner))].sort();
  const variants = ['before','current'];
  const views = [], medians = [], savings = [];
  assert(owners.length && stages.length && new Set(stages).size === stages.length);
  assert(Number.isSafeInteger(rounds) && rounds >= 3);
  assert(rows.every(row => stages.includes(row.stage) && variants.includes(row.variant) &&
      Number.isSafeInteger(row.round) && row.round > 0 && row.round <= rounds));
  const unique = uniqueExecutions(rows);
  for (const owner of owners) {
    const before = new Set(rows.filter(r=>r.owner===owner && r.variant==='before').flatMap(r=>r.ids));
    const current = new Set(rows.filter(r=>r.owner===owner && r.variant==='current').flatMap(r=>r.ids));
    for (const id of before) assert(current.has(id), 'lost sample ' + id + ' for ' + owner);
  }
  for (const variant of variants) {
    for (const owner of owners) for (const stage of [...stages, 'all']) {
      const selected = rows.filter(row => row.variant === variant && row.owner === owner &&
        (stage === 'all' || row.stage === stage));
      const series = [];
      for (let round = 1; round <= rounds; round++) {
        const result = summarize(selected.filter(row => row.round === round));
        const point = {owner, variant, stage, round, ...result};
        series.push(point);
        views.push(point);
      }
      medians.push({owner, variant, stage, ...distribution(series)});
    }
    for (let round = 1; round <= rounds; round++) {
      const selected = [...unique.values()].filter(entry => entry.cost.variant === variant && entry.cost.round === round);
      const jobs = selected.map(entry => entry.cost);
      const charged = selected.filter(entry=>entry.direct).map(entry=>entry.cost);
      savings.push({
        variant, round, unique:jobs.length, ownerJobs:selected.reduce((sum,e)=>sum+e.owners.length,0),
        sharedByOwners:selected.filter(e=>e.owners.length > 1).length,
        alreadyMeasured:jobs.length - charged.length, measuredCpuSeconds:total(jobs,'cpuSeconds'),
        additionalCpuSeconds:total(charged,'cpuSeconds')
      });
    }
  }
  return {views, medians, savings};
}
module.exports = {median, summarize, distribution, uniqueExecutions, calibrate};
