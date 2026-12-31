// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_wise"));
  assert.equal(labels.itemChoice("item_enhancement_wise"), true);
  assert.equal(labels.equipmentPriority("enhancement_wise"), 2);
  assert.equal(labels.purchaseNote("enhancement_wise"), "");
  assert.equal(catalog.item("item_enhancement_wise"), "睿智");
  assert.equal(catalog.asset("item", "enhancement_wise"), "assets/catalog/item-enhancement_wise.webp");
  assert.equal(legacy.item("enhancement_wise"), "enhancement wise");
  assert.equal(legacy.asset("item", "item_enhancement_wise"), "assets/item-enhancement_wise.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
