// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_stone_of_recall"));
  assert.equal(labels.itemChoice("item_stone_of_recall"), true);
  assert.equal(labels.equipmentPriority("stone_of_recall"), 2);
  assert.equal(labels.purchaseNote("stone_of_recall"), "");
  assert.equal(catalog.item("item_stone_of_recall"), "召回之石");
  assert.equal(catalog.asset("item", "stone_of_recall"), null);
  assert.equal(legacy.item("stone_of_recall"), "stone of recall");
  assert.equal(legacy.asset("item", "item_stone_of_recall"), "assets/item-stone_of_recall.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, item: () => ''}};
}

module.exports = {verify, invalid};
