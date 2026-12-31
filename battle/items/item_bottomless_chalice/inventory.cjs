// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_bottomless_chalice"));
  assert.equal(labels.itemChoice("item_bottomless_chalice"), true);
  assert.equal(labels.equipmentPriority("bottomless_chalice"), 2);
  assert.equal(labels.purchaseNote("bottomless_chalice"), "");
  assert.equal(catalog.item("item_bottomless_chalice"), "bottomless chalice");
  assert.equal(catalog.asset("item", "bottomless_chalice"), null);
  assert.equal(legacy.item("bottomless_chalice"), "bottomless chalice");
  assert.equal(legacy.asset("item", "item_bottomless_chalice"), "assets/item-bottomless_chalice.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, item: () => ''}};
}

module.exports = {verify, invalid};
