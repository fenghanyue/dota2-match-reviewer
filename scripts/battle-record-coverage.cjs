#!/usr/bin/env node
// Reports observed rows per exact ability/item key. Draft presence and observed
// rows are distinct. Test selection additionally requires indirect dependencies.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {eventKeys, register} = require('./battle-tests/event-keys.cjs');
const fields = ['casts', 'actions', 'hits', 'flights', 'links', 'phases', 'replicas',
  'regions', 'moves', 'channels', 'connections', 'innates'];

function declared(root) {
  const ids = new Map();
  for (const kind of fs.readdirSync(root, {withFileTypes: true})) {
    if (!kind.isDirectory()) continue;
    const directory = path.join(root, kind.name);
    for (const owner of fs.readdirSync(directory)) {
      const file = path.join(directory, owner, 'manifest.json');
      if (!fs.existsSync(file)) continue;
      const data = JSON.parse(fs.readFileSync(file));
      const keys = eventKeys(data);
      const unique = (data.talents || []).filter(key => key.startsWith('special_bonus_unique_'));
      assert.equal(new Set(unique).size, unique.length, 'duplicate unique talent for ' + owner);
      const implicit = unique.filter(key => !data.eventTalents?.includes(key));
      for (const key of [...keys, ...implicit]) register(ids, key, owner);
    }
  }
  return ids;
}

function collect(battle, record) {
  const key = index => battle.names[index];
  const cast = index => key(battle.casts[index]?.[1]);
  const rows = (field, read) => {
    for (const row of battle[field] || []) record(read(row), field);
  };
  for (const field of ['casts', 'hits', 'actions']) rows(field, row => key(row[1]));
  rows('flights', row => key(row[2]) || cast(row[6]));
  rows('links', row => key(row[8]));
  rows('phases', row => key(row[3]));
  rows('replicas', row => key(row[7]));
  rows('innates', row => key(row[5]));
  for (const field of ['regions', 'moves', 'channels', 'connections']) {
    rows(field, row => cast(row[2]));
  }
}

function report(directory, names) {
  const owners = declared(path.resolve(__dirname, '../battle'));
  const totals = new Map();
  const get = key => {
    if (!totals.has(key)) totals.set(key, {ids: new Set(), counts: Object.create(null)});
    return totals.get(key);
  };
  for (const key of owners.keys()) get(key);
  const seen = new Set();
  for (const filename of names) {
    const {id, battle} = JSON.parse(fs.readFileSync(path.join(directory, filename)));
    assert.equal(String(id) + '.json', filename);
    assert(!seen.has(id), 'duplicate match ' + id);
    seen.add(id);
    collect(battle, (key, field) => {
      const {ids, counts} = get(key || '(unkeyed)');
      ids.add(id);
      counts[field] = (counts[field] || 0) + 1;
    });
  }
  const lines = [['owner', 'key', 'matches', ...fields, 'ids'].join('\t')];
  for (const key of [...totals.keys()].sort()) {
    const {ids, counts} = get(key);
    lines.push([owners.get(key) || '(unregistered)', key, ids.size,
      ...fields.map(field => counts[field] || 0), [...ids].sort().join(',')].join('\t'));
  }
  return lines.join('\n') + '\n';
}
if (require.main === module) {
  const [dir, ...ids] = process.argv.slice(2);
  assert(dir, 'Usage: node scripts/battle-record-coverage.cjs <export-dir> [match-id ...]');
  const files = ids.length ? ids.map(id => id + '.json') : fs.readdirSync(dir).filter(f => /^\d+\.json$/.test(f)).sort();
  assert(files.length, 'no matching exports');
  process.stdout.write(report(dir, files));
}
module.exports = {collect, declared, report};
