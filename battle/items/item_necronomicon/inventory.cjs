// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_necronomicon"));
  assert.equal(labels.itemChoice("item_necronomicon"), true);
  assert.equal(labels.equipmentPriority("necronomicon"), 2);
  assert.equal(labels.purchaseNote("necronomicon"), "");
  assert.equal(catalog.item("item_necronomicon"), "死灵书");
  assert.equal(catalog.asset("item", "necronomicon"), "assets/catalog/item-necronomicon.webp");
  assert.equal(legacy.item("necronomicon"), "necronomicon");
  assert.equal(legacy.asset("item", "item_necronomicon"), "assets/item-necronomicon.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
