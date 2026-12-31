// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_void_stone"));
  assert.equal(labels.itemChoice("item_void_stone"), true);
  assert.equal(labels.equipmentPriority("void_stone"), 1);
  assert.equal(labels.purchaseNote("void_stone"), "");
  assert.equal(catalog.item("item_void_stone"), "虚无宝石");
  assert.equal(catalog.asset("item", "void_stone"), "assets/catalog/item-void_stone.webp");
  assert.equal(legacy.item("void_stone"), "void stone");
  assert.equal(legacy.asset("item", "item_void_stone"), "assets/item-void_stone.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
