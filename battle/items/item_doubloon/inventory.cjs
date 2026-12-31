// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_doubloon"));
  assert.equal(labels.itemChoice("item_doubloon"), true);
  assert.equal(labels.equipmentPriority("doubloon"), 2);
  assert.equal(labels.purchaseNote("doubloon"), "");
  assert.equal(catalog.item("item_doubloon"), "双面币");
  assert.equal(catalog.asset("item", "doubloon"), "assets/catalog/item-doubloon.webp");
  assert.equal(legacy.item("doubloon"), "doubloon");
  assert.equal(legacy.asset("item", "item_doubloon"), "assets/item-doubloon.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
