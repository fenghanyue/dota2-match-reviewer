// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_eagle"));
  assert.equal(labels.itemChoice("item_eagle"), true);
  assert.equal(labels.equipmentPriority("eagle"), 1);
  assert.equal(labels.purchaseNote("eagle"), "");
  assert.equal(catalog.item("item_eagle"), "鹰歌弓");
  assert.equal(catalog.asset("item", "eagle"), "assets/catalog/item-eagle.webp");
  assert.equal(legacy.item("eagle"), "eagle");
  assert.equal(legacy.asset("item", "item_eagle"), "assets/item-eagle.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
