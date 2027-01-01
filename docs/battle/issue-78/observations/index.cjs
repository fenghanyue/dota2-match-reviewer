#!/usr/bin/env node
// Locate the independent player and replay page checks for every indexed source.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {parseArgs} = require('node:util');
const root = path.resolve(__dirname, '../../../..');
const {catalog} = require(path.join(root, 'scripts/battle-tests/catalog.cjs'));
const {byReplay} = require(path.join(root, 'scripts/battle-tests/trace.cjs'));
const {requests} = require(path.join(root, 'scripts/battle-tests/page/trace.cjs'));
const {groups} = require('./run.cjs');

function index() {
  const records = new Map();
  function record(id, category, file, sample, steps) {
    const relative = path.relative(root, file).split(path.sep).join('/');
    assert(!relative.startsWith('..') && fs.statSync(file).isFile(), relative);
    if (!records.has(id)) {
      records.set(id, {id, category, relative, samples:new Set(), cases:0, draws:0});
    }
    const owner = records.get(id);
    assert.equal(owner.category, category, id);
    assert.equal(owner.relative, relative, id);
    if (sample) owner.samples.add(sample);
    assert(Number.isSafeInteger(steps) && steps > 0);
    owner.cases++;
    owner.draws += steps;
  }
  const {owners} = catalog();
  for (const [sample, rows] of byReplay()) {
    for (const test of rows) {
      const file = path.join(owners.get(test.id).owner, 'trace.cjs');
      record(test.id, '主回归', file, sample, requests(test).steps.length);
    }
  }
  for (const [sample, rows] of groups([])) {
    for (const test of rows) {
      const file = path.join(__dirname, test.id, 'trace.cjs');
      record(test.id, '补充实录', file, sample, requests(test).steps.length);
    }
  }
  const evidence = path.join(__dirname, '../results/item-constructions.tsv');
  const lines = fs.readFileSync(evidence, 'utf8').trimEnd().split('\n');
  const seen = new Set();
  for (const line of lines.slice(1)) {
    const [id, layer, sha, ...counts] = line.split('\t');
    assert(!seen.has(id + '/' + layer));
    seen.add(id + '/' + layer);
    assert.match(sha, /^[a-f0-9]{64}$/);
    assert.equal(counts.length, 4);
    assert(counts.every(number => number === counts[0]));
    record(id, '构造', path.join(__dirname, id, 'construct.cjs'), null, Number(counts[0]));
  }
  const indexed = [...owners].filter(([, spec]) =>
    fs.existsSync(path.join(spec.owner, 'index.js'))).map(([id]) => id);
  assert.deepEqual([...records.keys()].sort(), indexed.sort());
  return records;
}

function main(args) {
  const {values} = parseArgs({args, options:{owner:{type:'string', multiple:true, default:[]}}});
  const records = index();
  const ids = values.owner.length ? [...new Set(values.owner)] : [...records.keys()].sort();
  const rows = [['来源','验收入口','专项路径','实录编号','断言组','计划页面绘制']];
  for (const id of ids) {
    assert(records.has(id), 'unknown indexed source ' + id);
    const {category, relative, samples, cases, draws} = records.get(id);
    rows.push([id, category, relative, [...samples].sort().join(',') || '-', cases, draws]);
  }
  process.stdout.write(rows.map(row => row.join('\t') + '\n').join(''));
}
if (require.main === module) main(process.argv.slice(2));
module.exports = {index};
