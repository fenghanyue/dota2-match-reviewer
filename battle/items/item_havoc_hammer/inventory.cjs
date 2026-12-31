// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_havoc_hammer"));
  assert.equal(labels.itemChoice("item_havoc_hammer"), true);
  assert.equal(labels.equipmentPriority("havoc_hammer"), 2);
  assert.equal(labels.purchaseNote("havoc_hammer"), "");
  assert.equal(catalog.item("item_havoc_hammer"), "浩劫巨锤");
  assert.equal(catalog.asset("item", "havoc_hammer"), "assets/catalog/item-havoc_hammer.webp");
  assert.equal(legacy.item("havoc_hammer"), "havoc hammer");
  assert.equal(legacy.asset("item", "item_havoc_hammer"), "assets/item-havoc_hammer.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
