// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_evolved"));
  assert.equal(labels.itemChoice("item_enhancement_evolved"), true);
  assert.equal(labels.equipmentPriority("enhancement_evolved"), 2);
  assert.equal(labels.purchaseNote("enhancement_evolved"), "");
  assert.equal(catalog.item("item_enhancement_evolved"), "进化");
  assert.equal(catalog.asset("item", "enhancement_evolved"), "assets/catalog/item-enhancement_evolved.webp");
  assert.equal(legacy.item("enhancement_evolved"), "enhancement evolved");
  assert.equal(legacy.asset("item", "item_enhancement_evolved"), "assets/item-enhancement_evolved.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
