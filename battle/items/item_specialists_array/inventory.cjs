// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_specialists_array"));
  assert.equal(labels.itemChoice("item_specialists_array"), true);
  assert.equal(labels.equipmentPriority("specialists_array"), 2);
  assert.equal(labels.purchaseNote("specialists_array"), "");
  assert.equal(catalog.item("item_specialists_array"), "行家阵列");
  assert.equal(catalog.asset("item", "specialists_array"), "assets/catalog/item-specialists_array.webp");
  assert.equal(legacy.item("specialists_array"), "specialists array");
  assert.equal(legacy.asset("item", "item_specialists_array"), "assets/item-specialists_array.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
