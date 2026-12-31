// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_refresher"));
  assert.equal(labels.itemChoice("item_refresher"), true);
  assert.equal(labels.equipmentPriority("refresher"), 2);
  assert.equal(labels.purchaseNote("refresher"), "");
  assert.equal(catalog.item("item_refresher"), "刷新球");
  assert.equal(catalog.asset("item", "refresher"), "assets/catalog/item-refresher.webp");
  assert.equal(legacy.item("refresher"), "refresher");
  assert.equal(legacy.asset("item", "item_refresher"), "assets/item-refresher.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
