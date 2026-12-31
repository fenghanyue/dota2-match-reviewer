// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_unrelenting_eye"));
  assert.equal(labels.itemChoice("item_unrelenting_eye"), true);
  assert.equal(labels.equipmentPriority("unrelenting_eye"), 2);
  assert.equal(labels.purchaseNote("unrelenting_eye"), "");
  assert.equal(catalog.item("item_unrelenting_eye"), "不屈之眼");
  assert.equal(catalog.asset("item", "unrelenting_eye"), "assets/catalog/item-unrelenting_eye.webp");
  assert.equal(legacy.item("unrelenting_eye"), "unrelenting eye");
  assert.equal(legacy.asset("item", "item_unrelenting_eye"), "assets/item-unrelenting_eye.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
