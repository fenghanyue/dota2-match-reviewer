// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_witch_blade"));
  assert.equal(labels.itemChoice("item_witch_blade"), true);
  assert.equal(labels.equipmentPriority("witch_blade"), 2);
  assert.equal(labels.purchaseNote("witch_blade"), "");
  assert.equal(catalog.item("item_witch_blade"), "巫师之刃");
  assert.equal(catalog.asset("item", "witch_blade"), "assets/catalog/item-witch_blade.webp");
  assert.equal(legacy.item("witch_blade"), "witch blade");
  assert.equal(legacy.asset("item", "item_witch_blade"), "assets/item-witch_blade.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
