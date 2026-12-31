// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_vital"));
  assert.equal(labels.itemChoice("item_enhancement_vital"), true);
  assert.equal(labels.equipmentPriority("enhancement_vital"), 2);
  assert.equal(labels.purchaseNote("enhancement_vital"), "");
  assert.equal(catalog.item("item_enhancement_vital"), "活力");
  assert.equal(catalog.asset("item", "enhancement_vital"), "assets/catalog/item-enhancement_vital.webp");
  assert.equal(legacy.item("enhancement_vital"), "enhancement vital");
  assert.equal(legacy.asset("item", "item_enhancement_vital"), "assets/item-enhancement_vital.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
