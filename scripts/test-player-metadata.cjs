'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm');
require('./build-player.cjs').ensure();
const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
const labels = vm.runInNewContext(read('web/data.js') + '\nReplay.labels', {location: {search: ''}, URLSearchParams});
const items = path.resolve(__dirname, '../battle/items');
let checked = 0;
for (const id of fs.readdirSync(items)) {
  const source = path.join(items, id, 'metadata.json');
  if (!fs.existsSync(source)) continue;
  const {inventory} = JSON.parse(fs.readFileSync(source, 'utf8'));
  if (!inventory) continue;
  const key = id.slice(5);
  if ('priority' in inventory) assert.equal(labels.equipmentPriority(key), inventory.priority, id);
  if ('note' in inventory) assert.equal(labels.purchaseNote(key), inventory.note, id);
  if ('choice' in inventory) assert.equal(labels.itemChoice(id), inventory.choice, id);
  if ('counter' in inventory) assert.equal(labels.purchaseCounters[inventory.counter], key, id);
  checked++;
}
assert(checked > 0);

// An exact owner entry takes precedence even when a legacy prefix matches.
// Changing one owner must not change its sibling or an unknown old record.
const create = vm.runInNewContext(read('web/replay/records/lookups.js') + '\nrecordLabels', {owns: Object.hasOwn});
const one = {priority: 2, note: 'one', choice: true};
const two = {priority: 0, note: 'two', choice: false};
const config = {itemPrefixes: {old_: {priority: 1, note: 'fallback', choice: true}}, inventory: {old_a: one, old_b: two}};
const state = create(config);
const inspect = id => [state.equipmentPriority(id), state.purchaseNote(id), state.itemChoice('item_' + id)];
assert.deepEqual(inspect('old_a'), [2, 'one', true]);
assert.deepEqual(inspect('old_b'), [0, 'two', false]);
assert.deepEqual(inspect('old_c'), [1, 'fallback', true]);
one.priority = 3;
one.choice = false;
assert.deepEqual(inspect('old_a'), [3, 'one', false]);
assert.deepEqual(inspect('old_b'), [0, 'two', false]);
assert.deepEqual(inspect('old_c'), [1, 'fallback', true]);
console.log('PASS', checked, 'owner metadata records and isolated overrides');
