// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_heavy_blade"));
  assert.equal(labels.itemChoice("item_heavy_blade"), true);
  assert.equal(labels.equipmentPriority("heavy_blade"), 2);
  assert.equal(labels.purchaseNote("heavy_blade"), "");
  assert.equal(catalog.item("item_heavy_blade"), "行巫之祸");
  assert.equal(catalog.asset("item", "heavy_blade"), "assets/catalog/item-heavy_blade.webp");
  assert.equal(legacy.item("heavy_blade"), "heavy blade");
  assert.equal(legacy.asset("item", "item_heavy_blade"), "assets/item-heavy_blade.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
