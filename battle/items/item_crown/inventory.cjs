// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_crown"));
  assert.equal(labels.itemChoice("item_crown"), true);
  assert.equal(labels.equipmentPriority("crown"), 1);
  assert.equal(labels.purchaseNote("crown"), "");
  assert.equal(catalog.item("item_crown"), "王冠");
  assert.equal(catalog.asset("item", "crown"), "assets/catalog/item-crown.webp");
  assert.equal(legacy.item("crown"), "crown");
  assert.equal(legacy.asset("item", "item_crown"), "assets/item-crown.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
