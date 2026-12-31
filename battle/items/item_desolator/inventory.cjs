// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_desolator"));
  assert.equal(labels.itemChoice("item_desolator"), true);
  assert.equal(labels.equipmentPriority("desolator"), 2);
  assert.equal(labels.purchaseNote("desolator"), "");
  assert.equal(catalog.item("item_desolator"), "黯灭");
  assert.equal(catalog.asset("item", "desolator"), "assets/catalog/item-desolator.webp");
  assert.equal(legacy.item("desolator"), "desolator");
  assert.equal(legacy.asset("item", "item_desolator"), "assets/item-desolator.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
