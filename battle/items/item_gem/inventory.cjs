// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_gem"));
  assert.equal(labels.itemChoice("item_gem"), true);
  assert.equal(labels.equipmentPriority("gem"), 2);
  assert.equal(labels.purchaseNote("gem"), "");
  assert.equal(catalog.item("item_gem"), "真视宝石");
  assert.equal(catalog.asset("item", "gem"), "assets/catalog/item-gem.webp");
  assert.equal(legacy.item("gem"), "gem");
  assert.equal(legacy.asset("item", "item_gem"), "assets/item-gem.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
