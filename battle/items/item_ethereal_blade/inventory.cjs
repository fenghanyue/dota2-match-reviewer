// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ethereal_blade"));
  assert.equal(labels.itemChoice("item_ethereal_blade"), true);
  assert.equal(labels.equipmentPriority("ethereal_blade"), 2);
  assert.equal(labels.purchaseNote("ethereal_blade"), "");
  assert.equal(catalog.item("item_ethereal_blade"), "虚灵之刃");
  assert.equal(catalog.asset("item", "ethereal_blade"), "assets/catalog/item-ethereal_blade.webp");
  assert.equal(legacy.item("ethereal_blade"), "ethereal blade");
  assert.equal(legacy.asset("item", "item_ethereal_blade"), "assets/item-ethereal_blade.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
