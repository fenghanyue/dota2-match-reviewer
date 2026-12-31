// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_necronomicon_2"));
  assert.equal(labels.itemChoice("item_necronomicon_2"), true);
  assert.equal(labels.equipmentPriority("necronomicon_2"), 2);
  assert.equal(labels.purchaseNote("necronomicon_2"), "");
  assert.equal(catalog.item("item_necronomicon_2"), "死灵书");
  assert.equal(catalog.asset("item", "necronomicon_2"), "assets/catalog/item-necronomicon_2.webp");
  assert.equal(legacy.item("necronomicon_2"), "necronomicon 2");
  assert.equal(legacy.asset("item", "item_necronomicon_2"), "assets/item-necronomicon_2.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
