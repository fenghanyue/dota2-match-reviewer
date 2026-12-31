// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_black_powder_bag"));
  assert.equal(labels.itemChoice("item_black_powder_bag"), true);
  assert.equal(labels.equipmentPriority("black_powder_bag"), 2);
  assert.equal(labels.purchaseNote("black_powder_bag"), "");
  assert.equal(catalog.item("item_black_powder_bag"), "雷火弹");
  assert.equal(catalog.asset("item", "black_powder_bag"), "assets/catalog/item-black_powder_bag.webp");
  assert.equal(legacy.item("black_powder_bag"), "black powder bag");
  assert.equal(legacy.asset("item", "item_black_powder_bag"), "assets/item-black_powder_bag.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
