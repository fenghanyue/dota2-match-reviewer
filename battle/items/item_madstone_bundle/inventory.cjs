// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_madstone_bundle"));
  assert.equal(labels.itemChoice("item_madstone_bundle"), true);
  assert.equal(labels.equipmentPriority("madstone_bundle"), 2);
  assert.equal(labels.purchaseNote("madstone_bundle"), "");
  assert.equal(catalog.item("item_madstone_bundle"), "狂石包");
  assert.equal(catalog.asset("item", "madstone_bundle"), "assets/catalog/item-branches.webp");
  assert.equal(legacy.item("madstone_bundle"), "madstone bundle");
  assert.equal(legacy.asset("item", "item_madstone_bundle"), "assets/item-madstone_bundle.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
