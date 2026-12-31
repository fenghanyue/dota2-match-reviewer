// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_travel_boots_2"));
  assert.equal(labels.itemChoice("item_travel_boots_2"), true);
  assert.equal(labels.equipmentPriority("travel_boots_2"), 2);
  assert.equal(labels.purchaseNote("travel_boots_2"), "");
  assert.equal(catalog.item("item_travel_boots_2"), "远行鞋");
  assert.equal(catalog.asset("item", "travel_boots_2"), "assets/catalog/item-travel_boots_2.webp");
  assert.equal(legacy.item("travel_boots_2"), "travel boots 2");
  assert.equal(legacy.asset("item", "item_travel_boots_2"), "assets/item-travel_boots_2.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
