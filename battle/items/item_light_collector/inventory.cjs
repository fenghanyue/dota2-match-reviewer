// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_light_collector"));
  assert.equal(labels.itemChoice("item_light_collector"), true);
  assert.equal(labels.equipmentPriority("light_collector"), 2);
  assert.equal(labels.purchaseNote("light_collector"), "");
  assert.equal(catalog.item("item_light_collector"), "集光器");
  assert.equal(catalog.asset("item", "light_collector"), "assets/catalog/item-light_collector.webp");
  assert.equal(legacy.item("light_collector"), "light collector");
  assert.equal(legacy.asset("item", "item_light_collector"), "assets/item-light_collector.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
