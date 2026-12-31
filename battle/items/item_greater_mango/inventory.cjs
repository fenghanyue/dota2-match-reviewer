// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_greater_mango"));
  assert.equal(labels.itemChoice("item_greater_mango"), true);
  assert.equal(labels.equipmentPriority("greater_mango"), 2);
  assert.equal(labels.purchaseNote("greater_mango"), "");
  assert.equal(catalog.item("item_greater_mango"), "greater mango");
  assert.equal(catalog.asset("item", "greater_mango"), null);
  assert.equal(legacy.item("greater_mango"), "greater mango");
  assert.equal(legacy.asset("item", "item_greater_mango"), "assets/item-greater_mango.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, item: () => ''}};
}

module.exports = {verify, invalid};
