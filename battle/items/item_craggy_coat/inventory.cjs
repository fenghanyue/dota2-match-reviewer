// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_craggy_coat"));
  assert.equal(labels.itemChoice("item_craggy_coat"), true);
  assert.equal(labels.equipmentPriority("craggy_coat"), 2);
  assert.equal(labels.purchaseNote("craggy_coat"), "");
  assert.equal(catalog.item("item_craggy_coat"), "崎岖外衣");
  assert.equal(catalog.asset("item", "craggy_coat"), "assets/catalog/item-craggy_coat.webp");
  assert.equal(legacy.item("craggy_coat"), "craggy coat");
  assert.equal(legacy.asset("item", "item_craggy_coat"), "assets/item-craggy_coat.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
