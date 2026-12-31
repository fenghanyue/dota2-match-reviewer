// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_flicker"));
  assert.equal(labels.itemChoice("item_flicker"), true);
  assert.equal(labels.equipmentPriority("flicker"), 2);
  assert.equal(labels.purchaseNote("flicker"), "");
  assert.equal(catalog.item("item_flicker"), "闪灵");
  assert.equal(catalog.asset("item", "flicker"), "assets/catalog/item-flicker.webp");
  assert.equal(legacy.item("flicker"), "flicker");
  assert.equal(legacy.asset("item", "item_flicker"), "assets/item-flicker.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
