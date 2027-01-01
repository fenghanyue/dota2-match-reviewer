#!/usr/bin/env node
// Verify all supplemental JSONL observations, with strict coverage per source and mode.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {parseArgs} = require('node:util');
const root = path.resolve(__dirname, '../../../..');
const {groups} = require('./run.cjs');
const {requests} = require(path.join(root, 'scripts/battle-tests/page/trace.cjs'));
const {catalog} = require(path.join(root, 'scripts/battle-tests/catalog.cjs'));
const tag = row => [row.id, row.owner, row.key, row.layer, row.mode].join('/');

function expected() {
  const list = new Map(), covered = new Set();
  const digests = require('./inputs.json');
  const cases = groups([]);
  assert.deepEqual([...cases.keys()].sort(), Object.keys(digests).sort());
  for (const [id, checks] of cases) {
    assert.match(digests[id], /^[0-9a-f]{64}$/);
    for (const check of checks) {
      const {id:owner, key, layer} = check;
      covered.add(owner);
      const count = requests(check).steps.length;
      assert(count > 0);
      for (const mode of ['player', 'page']) {
        const row = {id, owner, key, layer, mode, sha256:digests[id], pageDraws:mode === 'page' ? count : 0};
        assert(!list.has(tag(row)));
        list.set(tag(row), row);
      }
    }
  }
  // Every source with an index and a manifest must have a clear test location.
  // Include sources without positive events via their explicit absence/fixture checks.
  for (const [id, owner] of catalog().owners) {
    if (!fs.existsSync(path.join(owner.owner, 'index.js'))) continue;
    const primary = fs.existsSync(path.join(owner.owner, 'trace.cjs'));
    const constructed = fs.existsSync(path.join(__dirname, id, 'construct.cjs'));
    assert.equal(Number(primary) + Number(constructed) + Number(covered.has(id)), 1, id);
  }
  return list;
}

function inspect(wanted, lines, source) {
  const seen = new Set();
  for (const line of lines) {
    const record = JSON.parse(line), name = tag(record);
    assert(!seen.has(name), 'duplicate observation ' + name);
    assert(wanted.has(name), 'unregistered observation ' + name);
    assert.deepEqual(record, {...wanted.get(name), source}, name);
    seen.add(name);
  }
  for (const name of wanted.keys()) assert(seen.has(name), 'missing observation ' + name);
}

function table(wanted) {
  const rows = [['比赛','来源','事件键','图层','每版页面绘制','输入 SHA-256']];
  for (const [key, row] of [...wanted].sort(([a], [b]) => a.localeCompare(b))) {
    if (row.mode === 'page') {
      assert(wanted.has(key.replace(/\/page$/, '/player')));
      rows.push([row.id, row.owner, row.key, row.layer, row.pageDraws, row.sha256]);
    }
  }
  return rows.map(row => row.join('\t') + '\n').join('');
}

function main(args) {
  const string = {type:'string'};
  const {values} = parseArgs({args, options:{before:string, current:string, out:string}});
  const wanted = expected();
  for (const [label, source] of [['before','baseline'], ['current','current']]) {
    const file = values[label];
    assert(file, 'pass --' + label + ' with the JSONL from run.cjs');
    inspect(wanted, fs.readFileSync(file, 'utf8').trimEnd().split(/\r?\n/), source);
  }
  const tsv = table(wanted);
  if (values.out) fs.writeFileSync(values.out, tsv, {flag:'wx'});
  else process.stdout.write(tsv);
}
if (require.main === module) main(process.argv.slice(2));
module.exports = {inspect, expected, table};
