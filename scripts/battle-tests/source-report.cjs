#!/usr/bin/env node
// Keep literal matches in the original audit distinct from current ownership.
// A trace is a concrete layer captured in one export. Other tests remain
// discoverable via --list even when a particular key has no such capture.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {catalog, root} = require('./catalog.cjs');
const {eventKeys} = require('./event-keys.cjs');
const {byReplay} = require('./trace.cjs');
const {declared} = require('../battle-record-coverage.cjs');
const old = require('../fixtures/battle/coverage-13d3fb0.json');

function report() {
  const registry = catalog();
  const published = new Set(old.explicit);
  assert.equal(published.size, old.explicit.length);
  const historical = path.join(root, 'docs/battle/issue-78/baseline.tsv');
  const entries = new Map();
  for (const line of fs.readFileSync(historical, 'utf8').trimEnd().split(/\r?\n/).slice(1)) {
    const [type, key] = line.split('\t');
    assert(type && key && !entries.has(key), 'invalid historical row ' + key);
    entries.set(key, type);
  }
  for (const key of published) assert(entries.has(key), 'unknown historical literal ' + key);
  const membership = new Map(), bindings = new Map();
  function assign(key, kind, owner) {
    if (!entries.has(key)) entries.set(key, kind);
    if (!membership.has(key)) membership.set(key, new Set());
    membership.get(key).add(owner);
  }
  for (const [id, {kind, manifest}] of registry.owners) {
    if (kind === 'heroes') assign(id, '英雄', id);
    for (const key of manifest.talents || []) assign(key, '天赋', id);
    for (const key of eventKeys(manifest)) {
      assign(key, key.startsWith('special_bonus_') ? '天赋' : kind === 'items' ? '物品' : '技能', id);
      assert(!bindings.has(key), 'duplicate event owner ' + key);
      bindings.set(key, id);
    }
  }
  const captures = new Map();
  for (const [sample, checks] of byReplay([])) {
    assert(registry.byId.has(sample), 'unknown trace sample ' + sample);
    for (const {id, key, layer} of checks) {
      assert.equal(bindings.get(key), id, 'trace source differs for ' + key);
      if (!captures.has(key)) captures.set(key, []);
      captures.get(key).push(sample + '/' + layer);
    }
  }
  const raw = declared(path.join(root, 'battle'));
  const table = [['类别', '内部名', '13d3fb0 完整字面量', '现行归属或天赋树', '事件键归属', '原始记录键归属', '逐图层实录断言']];
  for (const [key, type] of entries) {
    const owners = [...membership.get(key) || []].sort();
    table.push([type, key, Number(published.has(key)), owners.join(',') || '—', bindings.get(key) || '—',
      raw.get(key) || '—', (captures.get(key) || []).sort().join(',') || '—']);
  }
  return table;
}
if (require.main === module) {
  process.stdout.write(report().map(row => row.join('\t')).join('\n') + '\n');
}
module.exports = {report};
