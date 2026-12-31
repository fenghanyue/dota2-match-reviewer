// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_sange"));
  assert.equal(labels.itemChoice("item_sange"), true);
  assert.equal(labels.equipmentPriority("sange"), 2);
  assert.equal(labels.purchaseNote("sange"), "");
  assert.equal(catalog.item("item_sange"), "散华");
  assert.equal(catalog.asset("item", "sange"), "assets/catalog/item-sange.webp");
  assert.equal(legacy.item("sange"), "sange");
  assert.equal(legacy.asset("item", "item_sange"), "assets/item-sange.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
