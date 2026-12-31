// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_slippers"));
  assert.equal(labels.itemChoice("item_slippers"), true);
  assert.equal(labels.equipmentPriority("slippers"), 1);
  assert.equal(labels.purchaseNote("slippers"), "");
  assert.equal(catalog.item("item_slippers"), "敏捷便鞋");
  assert.equal(catalog.asset("item", "slippers"), "assets/catalog/item-slippers.webp");
  assert.equal(legacy.item("slippers"), "敏捷便鞋");
  assert.equal(legacy.asset("item", "item_slippers"), "assets/item-slippers.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
