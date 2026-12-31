// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_horizon"));
  assert.equal(labels.itemChoice("item_horizon"), true);
  assert.equal(labels.equipmentPriority("horizon"), 2);
  assert.equal(labels.purchaseNote("horizon"), "");
  assert.equal(catalog.item("item_horizon"), "horizon");
  assert.equal(catalog.asset("item", "horizon"), null);
  assert.equal(legacy.item("horizon"), "horizon");
  assert.equal(legacy.asset("item", "item_horizon"), "assets/item-horizon.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, item: () => ''}};
}

module.exports = {verify, invalid};
