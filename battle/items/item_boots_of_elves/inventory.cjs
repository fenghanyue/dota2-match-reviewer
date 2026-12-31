// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_boots_of_elves"));
  assert.equal(labels.itemChoice("item_boots_of_elves"), true);
  assert.equal(labels.equipmentPriority("boots_of_elves"), 1);
  assert.equal(labels.purchaseNote("boots_of_elves"), "");
  assert.equal(catalog.item("item_boots_of_elves"), "精灵布带");
  assert.equal(catalog.asset("item", "boots_of_elves"), "assets/catalog/item-boots_of_elves.webp");
  assert.equal(legacy.item("boots_of_elves"), "boots of elves");
  assert.equal(legacy.asset("item", "item_boots_of_elves"), "assets/item-boots_of_elves.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
