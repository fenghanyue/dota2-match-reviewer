// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_curious"));
  assert.equal(labels.itemChoice("item_enhancement_curious"), true);
  assert.equal(labels.equipmentPriority("enhancement_curious"), 2);
  assert.equal(labels.purchaseNote("enhancement_curious"), "");
  assert.equal(catalog.item("item_enhancement_curious"), "觉醒");
  assert.equal(catalog.asset("item", "enhancement_curious"), "assets/catalog/item-enhancement_curious.webp");
  assert.equal(legacy.item("enhancement_curious"), "enhancement curious");
  assert.equal(legacy.asset("item", "item_enhancement_curious"), "assets/item-enhancement_curious.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
