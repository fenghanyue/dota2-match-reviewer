// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_javelin"));
  assert.equal(labels.itemChoice("item_javelin"), true);
  assert.equal(labels.equipmentPriority("javelin"), 1);
  assert.equal(labels.purchaseNote("javelin"), "");
  assert.equal(catalog.item("item_javelin"), "标枪");
  assert.equal(catalog.asset("item", "javelin"), "assets/catalog/item-javelin.webp");
  assert.equal(legacy.item("javelin"), "javelin");
  assert.equal(legacy.asset("item", "item_javelin"), "assets/item-javelin.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
