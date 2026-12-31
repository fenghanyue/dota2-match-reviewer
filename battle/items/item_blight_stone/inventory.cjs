// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_blight_stone"));
  assert.equal(labels.itemChoice("item_blight_stone"), true);
  assert.equal(labels.equipmentPriority("blight_stone"), 2);
  assert.equal(labels.purchaseNote("blight_stone"), "");
  assert.equal(catalog.item("item_blight_stone"), "枯萎之珠");
  assert.equal(catalog.asset("item", "blight_stone"), "assets/catalog/item-blight_stone.webp");
  assert.equal(legacy.item("blight_stone"), "blight stone");
  assert.equal(legacy.asset("item", "item_blight_stone"), "assets/item-blight_stone.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
