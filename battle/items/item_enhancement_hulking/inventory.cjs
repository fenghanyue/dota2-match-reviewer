// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_hulking"));
  assert.equal(labels.itemChoice("item_enhancement_hulking"), true);
  assert.equal(labels.equipmentPriority("enhancement_hulking"), 2);
  assert.equal(labels.purchaseNote("enhancement_hulking"), "");
  assert.equal(catalog.item("item_enhancement_hulking"), "笨重");
  assert.equal(catalog.asset("item", "enhancement_hulking"), "assets/catalog/item-enhancement_hulking.webp");
  assert.equal(legacy.item("enhancement_hulking"), "enhancement hulking");
  assert.equal(legacy.asset("item", "item_enhancement_hulking"), "assets/item-enhancement_hulking.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
