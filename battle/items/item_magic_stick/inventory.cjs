// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_magic_stick"));
  assert.equal(labels.itemChoice("item_magic_stick"), true);
  assert.equal(labels.equipmentPriority("magic_stick"), 1);
  assert.equal(labels.purchaseNote("magic_stick"), "");
  assert.equal(catalog.item("item_magic_stick"), "魔棒");
  assert.equal(catalog.asset("item", "magic_stick"), "assets/catalog/item-magic_stick.webp");
  assert.equal(legacy.item("magic_stick"), "magic stick");
  assert.equal(legacy.asset("item", "item_magic_stick"), "assets/item-magic_stick.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
