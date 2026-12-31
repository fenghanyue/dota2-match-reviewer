// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_mutation_tombstone"));
  assert.equal(labels.itemChoice("item_mutation_tombstone"), true);
  assert.equal(labels.equipmentPriority("mutation_tombstone"), 2);
  assert.equal(labels.purchaseNote("mutation_tombstone"), "");
  assert.equal(catalog.item("item_mutation_tombstone"), "墓碑");
  assert.equal(catalog.asset("item", "mutation_tombstone"), "assets/catalog/item-mutation_tombstone.webp");
  assert.equal(legacy.item("mutation_tombstone"), "mutation tombstone");
  assert.equal(legacy.asset("item", "item_mutation_tombstone"), "assets/item-mutation_tombstone.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
