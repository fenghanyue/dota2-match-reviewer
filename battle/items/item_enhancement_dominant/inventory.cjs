// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_dominant"));
  assert.equal(labels.itemChoice("item_enhancement_dominant"), true);
  assert.equal(labels.equipmentPriority("enhancement_dominant"), 2);
  assert.equal(labels.purchaseNote("enhancement_dominant"), "");
  assert.equal(catalog.item("item_enhancement_dominant"), "专横");
  assert.equal(catalog.asset("item", "enhancement_dominant"), "assets/catalog/item-enhancement_dominant.webp");
  assert.equal(legacy.item("enhancement_dominant"), "enhancement dominant");
  assert.equal(legacy.asset("item", "item_enhancement_dominant"), "assets/item-enhancement_dominant.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
