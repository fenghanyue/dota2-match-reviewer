// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_harmonizer"));
  assert.equal(labels.itemChoice("item_harmonizer"), true);
  assert.equal(labels.equipmentPriority("harmonizer"), 2);
  assert.equal(labels.purchaseNote("harmonizer"), "");
  assert.equal(catalog.item("item_harmonizer"), "协和");
  assert.equal(catalog.asset("item", "harmonizer"), "assets/catalog/item-harmonizer.webp");
  assert.equal(legacy.item("harmonizer"), "harmonizer");
  assert.equal(legacy.asset("item", "item_harmonizer"), "assets/item-harmonizer.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
