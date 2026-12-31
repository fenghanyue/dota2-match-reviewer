// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_yasha"));
  assert.equal(labels.itemChoice("item_yasha"), true);
  assert.equal(labels.equipmentPriority("yasha"), 2);
  assert.equal(labels.purchaseNote("yasha"), "");
  assert.equal(catalog.item("item_yasha"), "夜叉");
  assert.equal(catalog.asset("item", "yasha"), "assets/catalog/item-yasha.webp");
  assert.equal(legacy.item("yasha"), "yasha");
  assert.equal(legacy.asset("item", "item_yasha"), "assets/item-yasha.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
