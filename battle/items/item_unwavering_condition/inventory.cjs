// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_unwavering_condition"));
  assert.equal(labels.itemChoice("item_unwavering_condition"), true);
  assert.equal(labels.equipmentPriority("unwavering_condition"), 2);
  assert.equal(labels.purchaseNote("unwavering_condition"), "");
  assert.equal(catalog.item("item_unwavering_condition"), "坚毅之件");
  assert.equal(catalog.asset("item", "unwavering_condition"), "assets/catalog/item-unwavering_condition.webp");
  assert.equal(legacy.item("unwavering_condition"), "unwavering condition");
  assert.equal(legacy.asset("item", "item_unwavering_condition"), "assets/item-unwavering_condition.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
