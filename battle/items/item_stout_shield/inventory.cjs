// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_stout_shield"));
  assert.equal(labels.itemChoice("item_stout_shield"), true);
  assert.equal(labels.equipmentPriority("stout_shield"), 2);
  assert.equal(labels.purchaseNote("stout_shield"), "");
  assert.equal(catalog.item("item_stout_shield"), "圆盾");
  assert.equal(catalog.asset("item", "stout_shield"), "assets/catalog/item-stout_shield.webp");
  assert.equal(legacy.item("stout_shield"), "stout shield");
  assert.equal(legacy.asset("item", "item_stout_shield"), "assets/item-stout_shield.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
