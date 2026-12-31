// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_stygian_desolator"));
  assert.equal(labels.itemChoice("item_stygian_desolator"), true);
  assert.equal(labels.equipmentPriority("stygian_desolator"), 2);
  assert.equal(labels.purchaseNote("stygian_desolator"), "");
  assert.equal(catalog.item("item_stygian_desolator"), "寂灭");
  assert.equal(catalog.asset("item", "stygian_desolator"), "assets/catalog/item-stygian_desolator.webp");
  assert.equal(legacy.item("stygian_desolator"), "stygian desolator");
  assert.equal(legacy.asset("item", "item_stygian_desolator"), "assets/item-stygian_desolator.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
