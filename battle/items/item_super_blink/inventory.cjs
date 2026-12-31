// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_super_blink"));
  assert.equal(labels.itemChoice("item_super_blink"), true);
  assert.equal(labels.equipmentPriority("super_blink"), 2);
  assert.equal(labels.purchaseNote("super_blink"), "");
  assert.equal(catalog.item("item_super_blink"), "super blink");
  assert.equal(catalog.asset("item", "super_blink"), null);
  assert.equal(legacy.item("super_blink"), "super blink");
  assert.equal(legacy.asset("item", "item_super_blink"), "assets/item-super_blink.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, item: () => ''}};
}

module.exports = {verify, invalid};
