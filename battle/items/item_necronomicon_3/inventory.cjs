// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_necronomicon_3"));
  assert.equal(labels.itemChoice("item_necronomicon_3"), true);
  assert.equal(labels.equipmentPriority("necronomicon_3"), 2);
  assert.equal(labels.purchaseNote("necronomicon_3"), "");
  assert.equal(catalog.item("item_necronomicon_3"), "死灵书");
  assert.equal(catalog.asset("item", "necronomicon_3"), "assets/catalog/item-necronomicon_3.webp");
  assert.equal(legacy.item("necronomicon_3"), "necronomicon 3");
  assert.equal(legacy.asset("item", "item_necronomicon_3"), "assets/item-necronomicon_3.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
