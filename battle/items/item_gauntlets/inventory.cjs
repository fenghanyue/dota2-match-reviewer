// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_gauntlets"));
  assert.equal(labels.itemChoice("item_gauntlets"), true);
  assert.equal(labels.equipmentPriority("gauntlets"), 1);
  assert.equal(labels.purchaseNote("gauntlets"), "");
  assert.equal(catalog.item("item_gauntlets"), "力量手套");
  assert.equal(catalog.asset("item", "gauntlets"), "assets/catalog/item-gauntlets.webp");
  assert.equal(legacy.item("gauntlets"), "gauntlets");
  assert.equal(legacy.asset("item", "item_gauntlets"), "assets/item-gauntlets.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
