// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_titanic"));
  assert.equal(labels.itemChoice("item_enhancement_titanic"), true);
  assert.equal(labels.equipmentPriority("enhancement_titanic"), 2);
  assert.equal(labels.purchaseNote("enhancement_titanic"), "");
  assert.equal(catalog.item("item_enhancement_titanic"), "巨神");
  assert.equal(catalog.asset("item", "enhancement_titanic"), "assets/catalog/item-enhancement_titanic.webp");
  assert.equal(legacy.item("enhancement_titanic"), "enhancement titanic");
  assert.equal(legacy.asset("item", "item_enhancement_titanic"), "assets/item-enhancement_titanic.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
