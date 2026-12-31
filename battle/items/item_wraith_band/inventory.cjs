// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_wraith_band"));
  assert.equal(labels.itemChoice("item_wraith_band"), true);
  assert.equal(labels.equipmentPriority("wraith_band"), 2);
  assert.equal(labels.purchaseNote("wraith_band"), "");
  assert.equal(catalog.item("item_wraith_band"), "怨灵系带");
  assert.equal(catalog.asset("item", "wraith_band"), "assets/catalog/item-wraith_band.webp");
  assert.equal(legacy.item("wraith_band"), "怨灵系带");
  assert.equal(legacy.asset("item", "item_wraith_band"), "assets/item-wraith_band.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
