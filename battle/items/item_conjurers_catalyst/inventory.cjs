// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_conjurers_catalyst"));
  assert.equal(labels.itemChoice("item_conjurers_catalyst"), true);
  assert.equal(labels.equipmentPriority("conjurers_catalyst"), 2);
  assert.equal(labels.purchaseNote("conjurers_catalyst"), "");
  assert.equal(catalog.item("item_conjurers_catalyst"), "咒术师触媒");
  assert.equal(catalog.asset("item", "conjurers_catalyst"), "assets/catalog/item-conjurers_catalyst.webp");
  assert.equal(legacy.item("conjurers_catalyst"), "conjurers catalyst");
  assert.equal(legacy.asset("item", "item_conjurers_catalyst"), "assets/item-conjurers_catalyst.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
