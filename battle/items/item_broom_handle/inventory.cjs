// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_broom_handle"));
  assert.equal(labels.itemChoice("item_broom_handle"), true);
  assert.equal(labels.equipmentPriority("broom_handle"), 2);
  assert.equal(labels.purchaseNote("broom_handle"), "");
  assert.equal(catalog.item("item_broom_handle"), "扫帚柄");
  assert.equal(catalog.asset("item", "broom_handle"), "assets/catalog/item-broom_handle.webp");
  assert.equal(legacy.item("broom_handle"), "broom handle");
  assert.equal(legacy.asset("item", "item_broom_handle"), "assets/item-broom_handle.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
