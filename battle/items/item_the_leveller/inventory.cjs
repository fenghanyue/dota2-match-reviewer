// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_the_leveller"));
  assert.equal(labels.itemChoice("item_the_leveller"), true);
  assert.equal(labels.equipmentPriority("the_leveller"), 2);
  assert.equal(labels.purchaseNote("the_leveller"), "");
  assert.equal(catalog.item("item_the_leveller"), "平世剑");
  assert.equal(catalog.asset("item", "the_leveller"), "assets/catalog/item-the_leveller.webp");
  assert.equal(legacy.item("the_leveller"), "the leveller");
  assert.equal(legacy.asset("item", "item_the_leveller"), "assets/item-the_leveller.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
