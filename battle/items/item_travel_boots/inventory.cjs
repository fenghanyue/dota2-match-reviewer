// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_travel_boots"));
  assert.equal(labels.itemChoice("item_travel_boots"), true);
  assert.equal(labels.equipmentPriority("travel_boots"), 2);
  assert.equal(labels.purchaseNote("travel_boots"), "");
  assert.equal(catalog.item("item_travel_boots"), "远行鞋");
  assert.equal(catalog.asset("item", "travel_boots"), "assets/catalog/item-travel_boots.webp");
  assert.equal(legacy.item("travel_boots"), "travel boots");
  assert.equal(legacy.asset("item", "item_travel_boots"), "assets/item-travel_boots.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
