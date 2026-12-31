// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_grove_bow"));
  assert.equal(labels.itemChoice("item_grove_bow"), true);
  assert.equal(labels.equipmentPriority("grove_bow"), 2);
  assert.equal(labels.purchaseNote("grove_bow"), "");
  assert.equal(catalog.item("item_grove_bow"), "林野长弓");
  assert.equal(catalog.asset("item", "grove_bow"), "assets/catalog/item-grove_bow.webp");
  assert.equal(legacy.item("grove_bow"), "grove bow");
  assert.equal(legacy.asset("item", "item_grove_bow"), "assets/item-grove_bow.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
