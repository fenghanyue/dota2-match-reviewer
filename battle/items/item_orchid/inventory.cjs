// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_orchid"));
  assert.equal(labels.itemChoice("item_orchid"), true);
  assert.equal(labels.equipmentPriority("orchid"), 2);
  assert.equal(labels.purchaseNote("orchid"), "");
  assert.equal(catalog.item("item_orchid"), "紫怨");
  assert.equal(catalog.asset("item", "orchid"), "assets/catalog/item-orchid.webp");
  assert.equal(legacy.item("orchid"), "orchid");
  assert.equal(legacy.asset("item", "item_orchid"), "assets/item-orchid.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
