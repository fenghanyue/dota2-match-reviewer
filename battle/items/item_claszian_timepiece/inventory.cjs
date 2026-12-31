// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_claszian_timepiece"));
  assert.equal(labels.itemChoice("item_claszian_timepiece"), true);
  assert.equal(labels.equipmentPriority("claszian_timepiece"), 2);
  assert.equal(labels.purchaseNote("claszian_timepiece"), "");
  assert.equal(catalog.item("item_claszian_timepiece"), "超维视界怀表");
  assert.equal(catalog.asset("item", "claszian_timepiece"), null);
  assert.equal(legacy.item("claszian_timepiece"), "claszian timepiece");
  assert.equal(legacy.asset("item", "item_claszian_timepiece"), "assets/item-claszian_timepiece.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, item: () => ''}};
}

module.exports = {verify, invalid};
