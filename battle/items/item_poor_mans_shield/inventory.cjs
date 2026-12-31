// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_poor_mans_shield"));
  assert.equal(labels.itemChoice("item_poor_mans_shield"), true);
  assert.equal(labels.equipmentPriority("poor_mans_shield"), 2);
  assert.equal(labels.purchaseNote("poor_mans_shield"), "");
  assert.equal(catalog.item("item_poor_mans_shield"), "穷鬼盾");
  assert.equal(catalog.asset("item", "poor_mans_shield"), "assets/catalog/item-poor_mans_shield.webp");
  assert.equal(legacy.item("poor_mans_shield"), "poor mans shield");
  assert.equal(legacy.asset("item", "item_poor_mans_shield"), "assets/item-poor_mans_shield.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
