// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_mask_of_madness"));
  assert.equal(labels.itemChoice("item_mask_of_madness"), true);
  assert.equal(labels.equipmentPriority("mask_of_madness"), 2);
  assert.equal(labels.purchaseNote("mask_of_madness"), "");
  assert.equal(catalog.item("item_mask_of_madness"), "疯狂面具");
  assert.equal(catalog.asset("item", "mask_of_madness"), "assets/catalog/item-mask_of_madness.webp");
  assert.equal(legacy.item("mask_of_madness"), "mask of madness");
  assert.equal(legacy.asset("item", "item_mask_of_madness"), "assets/item-mask_of_madness.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
