// Run the item's own expectations with the live and offline player catalogs.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {parseArgs} = require('node:util');

const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const {values} = parseArgs({options: {owner: {type: 'string', multiple: true}}});

async function main() {
  require('./build-player.cjs').ensure();
  const records = new vm.Script(read('web/data.js') + '\nReplay', {filename: 'web/data.js'});
  const source = JSON.parse(read('scripts/catalog-7.42.json'));
  const open = online => records.runInNewContext({
    location: {search: ''}, URLSearchParams,
    fetch: async () => ({ok: online, json: async () => source})
  });
  const catalog = open(true);
  await catalog.loadCatalog();
  const legacy = open(false);
  const items = new Set(vm.runInNewContext(read('web/battle-catalog.js') + '\nBattleCatalog.items'));
  const registered = new Map();
  for (const dir of fs.readdirSync(path.join(root, 'battle/items'), {withFileTypes: true})) {
    if (!dir.isDirectory()) continue;
    const folder = path.join(root, 'battle/items', dir.name);
    const {id} = JSON.parse(fs.readFileSync(path.join(folder, 'manifest.json'), 'utf8'));
    assert.equal(id, dir.name);
    registered.set(id, path.join(folder, 'inventory.cjs'));
  }
  const requested = new Set(values.owner);
  const keys = requested.size ? [...requested].filter(k => k.startsWith('item_')) : [...registered.keys()];
  assert(keys.length, 'Select at least one item');
  if (!requested.size) assert.deepEqual(new Set(registered.keys()), items, 'different item inventories');
  for (const id of keys.sort()) {
    assert(registered.has(id), 'Unknown item ' + id);
    const {verify, invalid} = require(registered.get(id));
    const input = {catalog, legacy, labels: catalog.labels, items};
    try {
      verify(input);
      assert.throws(() => verify(invalid(input)), assert.AssertionError, id + ' accepted a damaged display');
    } catch (error) {
      error.message = id + ' ' + error.message;
      throw error;
    }
  }
  console.log('OK', keys.length, 'individual item display checks and rejection cases');
}
main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
