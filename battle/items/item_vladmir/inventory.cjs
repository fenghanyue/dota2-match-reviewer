// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_vladmir"));
  assert.equal(labels.itemChoice("item_vladmir"), true);
  assert.equal(labels.equipmentPriority("vladmir"), 2);
  assert.equal(labels.purchaseNote("vladmir"), "");
  assert.equal(catalog.item("item_vladmir"), "弗拉迪米尔的祭品");
  assert.equal(catalog.asset("item", "vladmir"), "assets/catalog/item-vladmir.webp");
  assert.equal(legacy.item("vladmir"), "vladmir");
  assert.equal(legacy.asset("item", "item_vladmir"), "assets/item-vladmir.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
