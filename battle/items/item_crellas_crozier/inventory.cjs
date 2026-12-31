// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_crellas_crozier"));
  assert.equal(labels.itemChoice("item_crellas_crozier"), true);
  assert.equal(labels.equipmentPriority("crellas_crozier"), 2);
  assert.equal(labels.purchaseNote("crellas_crozier"), "");
  assert.equal(catalog.item("item_crellas_crozier"), "克莱拉牧杖");
  assert.equal(catalog.asset("item", "crellas_crozier"), "assets/catalog/item-crellas_crozier.webp");
  assert.equal(legacy.item("crellas_crozier"), "crellas crozier");
  assert.equal(legacy.asset("item", "item_crellas_crozier"), "assets/item-crellas_crozier.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
