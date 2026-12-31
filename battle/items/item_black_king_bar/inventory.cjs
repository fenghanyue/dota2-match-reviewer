// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_black_king_bar"));
  assert.equal(labels.itemChoice("item_black_king_bar"), true);
  assert.equal(labels.equipmentPriority("black_king_bar"), 2);
  assert.equal(labels.purchaseNote("black_king_bar"), "");
  assert.equal(catalog.item("item_black_king_bar"), "黑皇杖");
  assert.equal(catalog.asset("item", "black_king_bar"), "assets/catalog/item-black_king_bar.webp");
  assert.equal(legacy.item("black_king_bar"), "黑皇杖");
  assert.equal(legacy.asset("item", "item_black_king_bar"), "assets/item-black_king_bar.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
