// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_demon_edge"));
  assert.equal(labels.itemChoice("item_demon_edge"), true);
  assert.equal(labels.equipmentPriority("demon_edge"), 1);
  assert.equal(labels.purchaseNote("demon_edge"), "");
  assert.equal(catalog.item("item_demon_edge"), "恶魔刀锋");
  assert.equal(catalog.asset("item", "demon_edge"), "assets/catalog/item-demon_edge.webp");
  assert.equal(legacy.item("demon_edge"), "demon edge");
  assert.equal(legacy.asset("item", "item_demon_edge"), "assets/item-demon_edge.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
