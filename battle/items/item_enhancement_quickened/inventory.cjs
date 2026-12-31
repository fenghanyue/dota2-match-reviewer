// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_quickened"));
  assert.equal(labels.itemChoice("item_enhancement_quickened"), true);
  assert.equal(labels.equipmentPriority("enhancement_quickened"), 2);
  assert.equal(labels.purchaseNote("enhancement_quickened"), "");
  assert.equal(catalog.item("item_enhancement_quickened"), "迅速");
  assert.equal(catalog.asset("item", "enhancement_quickened"), "assets/catalog/item-enhancement_quickened.webp");
  assert.equal(legacy.item("enhancement_quickened"), "enhancement quickened");
  assert.equal(legacy.asset("item", "item_enhancement_quickened"), "assets/item-enhancement_quickened.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
