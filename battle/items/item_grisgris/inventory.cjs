// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_grisgris"));
  assert.equal(labels.itemChoice("item_grisgris"), true);
  assert.equal(labels.equipmentPriority("grisgris"), 2);
  assert.equal(labels.purchaseNote("grisgris"), "");
  assert.equal(catalog.item("item_grisgris"), "驱邪护符");
  assert.equal(catalog.asset("item", "grisgris"), "assets/catalog/item-grisgris.webp");
  assert.equal(legacy.item("grisgris"), "grisgris");
  assert.equal(legacy.asset("item", "item_grisgris"), "assets/item-grisgris.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
