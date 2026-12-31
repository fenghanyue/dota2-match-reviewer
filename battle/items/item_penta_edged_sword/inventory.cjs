// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_penta_edged_sword"));
  assert.equal(labels.itemChoice("item_penta_edged_sword"), true);
  assert.equal(labels.equipmentPriority("penta_edged_sword"), 2);
  assert.equal(labels.purchaseNote("penta_edged_sword"), "");
  assert.equal(catalog.item("item_penta_edged_sword"), "五锋长剑");
  assert.equal(catalog.asset("item", "penta_edged_sword"), "assets/catalog/item-penta_edged_sword.webp");
  assert.equal(legacy.item("penta_edged_sword"), "penta edged sword");
  assert.equal(legacy.asset("item", "item_penta_edged_sword"), "assets/item-penta_edged_sword.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
