// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_splintmail"));
  assert.equal(labels.itemChoice("item_splintmail"), true);
  assert.equal(labels.equipmentPriority("splintmail"), 2);
  assert.equal(labels.purchaseNote("splintmail"), "");
  assert.equal(catalog.item("item_splintmail"), "片甲");
  assert.equal(catalog.asset("item", "splintmail"), "assets/catalog/item-splintmail.webp");
  assert.equal(legacy.item("splintmail"), "splintmail");
  assert.equal(legacy.asset("item", "item_splintmail"), "assets/item-splintmail.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
