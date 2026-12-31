// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ash_legion_shield"));
  assert.equal(labels.itemChoice("item_ash_legion_shield"), true);
  assert.equal(labels.equipmentPriority("ash_legion_shield"), 2);
  assert.equal(labels.purchaseNote("ash_legion_shield"), "");
  assert.equal(catalog.item("item_ash_legion_shield"), "余烬军团战盾");
  assert.equal(catalog.asset("item", "ash_legion_shield"), "assets/catalog/item-ash_legion_shield.webp");
  assert.equal(legacy.item("ash_legion_shield"), "ash legion shield");
  assert.equal(legacy.asset("item", "item_ash_legion_shield"), "assets/item-ash_legion_shield.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
