// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_abyssal_blade"));
  assert.equal(labels.itemChoice("item_abyssal_blade"), true);
  assert.equal(labels.equipmentPriority("abyssal_blade"), 2);
  assert.equal(labels.purchaseNote("abyssal_blade"), "");
  assert.equal(catalog.item("item_abyssal_blade"), "深渊之刃");
  assert.equal(catalog.asset("item", "abyssal_blade"), "assets/catalog/item-abyssal_blade.webp");
  assert.equal(legacy.item("abyssal_blade"), "abyssal blade");
  assert.equal(legacy.asset("item", "item_abyssal_blade"), "assets/item-abyssal_blade.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
