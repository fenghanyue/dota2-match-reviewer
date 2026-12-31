// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_chainmail"));
  assert.equal(labels.itemChoice("item_chainmail"), true);
  assert.equal(labels.equipmentPriority("chainmail"), 1);
  assert.equal(labels.purchaseNote("chainmail"), "");
  assert.equal(catalog.item("item_chainmail"), "锁子甲");
  assert.equal(catalog.asset("item", "chainmail"), "assets/catalog/item-chainmail.webp");
  assert.equal(legacy.item("chainmail"), "chainmail");
  assert.equal(legacy.asset("item", "item_chainmail"), "assets/item-chainmail.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
