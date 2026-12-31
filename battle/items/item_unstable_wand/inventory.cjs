// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_unstable_wand"));
  assert.equal(labels.itemChoice("item_unstable_wand"), true);
  assert.equal(labels.equipmentPriority("unstable_wand"), 2);
  assert.equal(labels.purchaseNote("unstable_wand"), "");
  assert.equal(catalog.item("item_unstable_wand"), "豚杆");
  assert.equal(catalog.asset("item", "unstable_wand"), "assets/catalog/item-unstable_wand.webp");
  assert.equal(legacy.item("unstable_wand"), "unstable wand");
  assert.equal(legacy.asset("item", "item_unstable_wand"), "assets/item-unstable_wand.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
