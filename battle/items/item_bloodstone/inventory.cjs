// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_bloodstone"));
  assert.equal(labels.itemChoice("item_bloodstone"), true);
  assert.equal(labels.equipmentPriority("bloodstone"), 2);
  assert.equal(labels.purchaseNote("bloodstone"), "");
  assert.equal(catalog.item("item_bloodstone"), "血精石");
  assert.equal(catalog.asset("item", "bloodstone"), "assets/catalog/item-bloodstone.webp");
  assert.equal(legacy.item("bloodstone"), "bloodstone");
  assert.equal(legacy.asset("item", "item_bloodstone"), "assets/item-bloodstone.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
