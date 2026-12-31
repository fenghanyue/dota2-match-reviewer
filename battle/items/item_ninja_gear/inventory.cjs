// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ninja_gear"));
  assert.equal(labels.itemChoice("item_ninja_gear"), true);
  assert.equal(labels.equipmentPriority("ninja_gear"), 2);
  assert.equal(labels.purchaseNote("ninja_gear"), "");
  assert.equal(catalog.item("item_ninja_gear"), "忍者用具");
  assert.equal(catalog.asset("item", "ninja_gear"), "assets/catalog/item-ninja_gear.webp");
  assert.equal(legacy.item("ninja_gear"), "ninja gear");
  assert.equal(legacy.asset("item", "item_ninja_gear"), "assets/item-ninja_gear.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
