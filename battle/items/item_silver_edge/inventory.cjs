// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_silver_edge"));
  assert.equal(labels.itemChoice("item_silver_edge"), true);
  assert.equal(labels.equipmentPriority("silver_edge"), 2);
  assert.equal(labels.purchaseNote("silver_edge"), "");
  assert.equal(catalog.item("item_silver_edge"), "白银之锋");
  assert.equal(catalog.asset("item", "silver_edge"), "assets/catalog/item-silver_edge.webp");
  assert.equal(legacy.item("silver_edge"), "silver edge");
  assert.equal(legacy.asset("item", "item_silver_edge"), "assets/item-silver_edge.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
