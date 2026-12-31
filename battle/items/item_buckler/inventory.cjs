// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_buckler"));
  assert.equal(labels.itemChoice("item_buckler"), true);
  assert.equal(labels.equipmentPriority("buckler"), 2);
  assert.equal(labels.purchaseNote("buckler"), "");
  assert.equal(catalog.item("item_buckler"), "玄冥盾牌");
  assert.equal(catalog.asset("item", "buckler"), "assets/catalog/item-buckler.webp");
  assert.equal(legacy.item("buckler"), "buckler");
  assert.equal(legacy.asset("item", "item_buckler"), "assets/item-buckler.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
