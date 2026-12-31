// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_claymore"));
  assert.equal(labels.itemChoice("item_claymore"), true);
  assert.equal(labels.equipmentPriority("claymore"), 1);
  assert.equal(labels.purchaseNote("claymore"), "");
  assert.equal(catalog.item("item_claymore"), "大剑");
  assert.equal(catalog.asset("item", "claymore"), "assets/catalog/item-claymore.webp");
  assert.equal(legacy.item("claymore"), "claymore");
  assert.equal(legacy.asset("item", "item_claymore"), "assets/item-claymore.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
