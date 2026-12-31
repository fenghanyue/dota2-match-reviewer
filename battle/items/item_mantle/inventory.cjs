// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_mantle"));
  assert.equal(labels.itemChoice("item_mantle"), true);
  assert.equal(labels.equipmentPriority("mantle"), 1);
  assert.equal(labels.purchaseNote("mantle"), "");
  assert.equal(catalog.item("item_mantle"), "智力斗篷");
  assert.equal(catalog.asset("item", "mantle"), "assets/catalog/item-mantle.webp");
  assert.equal(legacy.item("mantle"), "mantle");
  assert.equal(legacy.asset("item", "item_mantle"), "assets/item-mantle.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
