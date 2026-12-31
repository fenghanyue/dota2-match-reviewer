// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_cloak"));
  assert.equal(labels.itemChoice("item_cloak"), true);
  assert.equal(labels.equipmentPriority("cloak"), 1);
  assert.equal(labels.purchaseNote("cloak"), "");
  assert.equal(catalog.item("item_cloak"), "抗魔斗篷");
  assert.equal(catalog.asset("item", "cloak"), "assets/catalog/item-cloak.webp");
  assert.equal(legacy.item("cloak"), "cloak");
  assert.equal(legacy.asset("item", "item_cloak"), "assets/item-cloak.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
