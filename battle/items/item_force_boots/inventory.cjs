// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_force_boots"));
  assert.equal(labels.itemChoice("item_force_boots"), true);
  assert.equal(labels.equipmentPriority("force_boots"), 2);
  assert.equal(labels.purchaseNote("force_boots"), "");
  assert.equal(catalog.item("item_force_boots"), "原力鞋");
  assert.equal(catalog.asset("item", "force_boots"), "assets/catalog/item-force_boots.webp");
  assert.equal(legacy.item("force_boots"), "force boots");
  assert.equal(legacy.asset("item", "item_force_boots"), "assets/item-force_boots.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
