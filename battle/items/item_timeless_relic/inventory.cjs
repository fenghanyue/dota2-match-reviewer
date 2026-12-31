// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_timeless_relic"));
  assert.equal(labels.itemChoice("item_timeless_relic"), true);
  assert.equal(labels.equipmentPriority("timeless_relic"), 2);
  assert.equal(labels.purchaseNote("timeless_relic"), "");
  assert.equal(catalog.item("item_timeless_relic"), "永恒遗物");
  assert.equal(catalog.asset("item", "timeless_relic"), "assets/catalog/item-timeless_relic.webp");
  assert.equal(legacy.item("timeless_relic"), "timeless relic");
  assert.equal(legacy.asset("item", "item_timeless_relic"), "assets/item-timeless_relic.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
