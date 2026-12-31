// Cross-check the raw-column ownership against the Java build inputs. A
// unique talent can be observed without the hero occupying a roster slot.
'use strict';
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const path = require('node:path');
const {catalog, root} = require('./catalog.cjs');
const {resolver, dependencies} = require('./dependencies.cjs');
const {declared} = require('../battle-record-coverage.cjs');
const {report} = require('./source-report.cjs');

const source = [
  'import json, runpy',
  'api = runpy.run_path("parser/sources.py")',
  'manifests = api["manifests"]()',
  'owners = {key: owner for owner, (_, _, meta) in manifests.items() for key in api["source_keys"](meta)}',
  'print(json.dumps(owners))'
].join('\n');
const parser = JSON.parse(execFileSync('python3', ['-c', source], {cwd:root, encoding:'utf8'}));
const raw = declared(path.join(root, 'battle'));
assert.deepEqual(raw, new Map(Object.entries(parser)));
const table = new Map(report().slice(1).map(row => [row[1], row]));
const registry = catalog(), lookup = resolver(registry);
const heroes = [...registry.owners.keys()].filter(id => registry.owners.get(id).kind === 'heroes');
let unique = 0;
for (const [key, owner] of raw) {
  const row = table.get(key);
  assert.equal(row[5], owner, key);
  assert.ok(row[3].split(',').includes(owner), key);
  if (!key.startsWith('special_bonus_unique_')) continue;
  unique++;
  assert.deepEqual([...lookup.resolve(key)], [owner], key);
  assert.deepEqual([...lookup.resolve('modifier_' + key)], [owner], key);
  const data = {heroNames:[heroes.find(id => id !== owner)], battle:{names:[key]}};
  const selected = dependencies(data, registry, lookup);
  assert.equal(selected.get(owner), 'battle.names:' + key, key);
}
assert.ok(unique > 0);
console.log('PASS', raw.size, 'Java and raw keys including', unique, 'unique talents and off-roster dependencies');
