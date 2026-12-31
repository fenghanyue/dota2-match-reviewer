// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_consecrated_wraps"));
  assert.equal(labels.itemChoice("item_consecrated_wraps"), true);
  assert.equal(labels.equipmentPriority("consecrated_wraps"), 2);
  assert.equal(labels.purchaseNote("consecrated_wraps"), "");
  assert.equal(catalog.item("item_consecrated_wraps"), "圣化护服");
  assert.equal(catalog.asset("item", "consecrated_wraps"), "assets/catalog/item-consecrated_wraps.webp");
  assert.equal(legacy.item("consecrated_wraps"), "consecrated wraps");
  assert.equal(legacy.asset("item", "item_consecrated_wraps"), "assets/item-consecrated_wraps.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
