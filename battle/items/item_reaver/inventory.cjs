// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_reaver"));
  assert.equal(labels.itemChoice("item_reaver"), true);
  assert.equal(labels.equipmentPriority("reaver"), 1);
  assert.equal(labels.purchaseNote("reaver"), "");
  assert.equal(catalog.item("item_reaver"), "掠夺者之斧");
  assert.equal(catalog.asset("item", "reaver"), "assets/catalog/item-reaver.webp");
  assert.equal(legacy.item("reaver"), "reaver");
  assert.equal(legacy.asset("item", "item_reaver"), "assets/item-reaver.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
