// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_timeless"));
  assert.equal(labels.itemChoice("item_enhancement_timeless"), true);
  assert.equal(labels.equipmentPriority("enhancement_timeless"), 2);
  assert.equal(labels.purchaseNote("enhancement_timeless"), "");
  assert.equal(catalog.item("item_enhancement_timeless"), "永恒");
  assert.equal(catalog.asset("item", "enhancement_timeless"), "assets/catalog/item-enhancement_timeless.webp");
  assert.equal(legacy.item("enhancement_timeless"), "enhancement timeless");
  assert.equal(legacy.asset("item", "item_enhancement_timeless"), "assets/item-enhancement_timeless.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
