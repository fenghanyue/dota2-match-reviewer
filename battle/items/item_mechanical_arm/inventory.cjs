// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_mechanical_arm"));
  assert.equal(labels.itemChoice("item_mechanical_arm"), true);
  assert.equal(labels.equipmentPriority("mechanical_arm"), 2);
  assert.equal(labels.purchaseNote("mechanical_arm"), "");
  assert.equal(catalog.item("item_mechanical_arm"), "mechanical arm");
  assert.equal(catalog.asset("item", "mechanical_arm"), null);
  assert.equal(legacy.item("mechanical_arm"), "mechanical arm");
  assert.equal(legacy.asset("item", "item_mechanical_arm"), "assets/item-mechanical_arm.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, item: () => ''}};
}

module.exports = {verify, invalid};
