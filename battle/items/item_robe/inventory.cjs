// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_robe"));
  assert.equal(labels.itemChoice("item_robe"), true);
  assert.equal(labels.equipmentPriority("robe"), 1);
  assert.equal(labels.purchaseNote("robe"), "");
  assert.equal(catalog.item("item_robe"), "法师长袍");
  assert.equal(catalog.asset("item", "robe"), "assets/catalog/item-robe.webp");
  assert.equal(legacy.item("robe"), "robe");
  assert.equal(legacy.asset("item", "item_robe"), "assets/item-robe.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
