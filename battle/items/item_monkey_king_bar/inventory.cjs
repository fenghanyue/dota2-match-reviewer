// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_monkey_king_bar"));
  assert.equal(labels.itemChoice("item_monkey_king_bar"), true);
  assert.equal(labels.equipmentPriority("monkey_king_bar"), 2);
  assert.equal(labels.purchaseNote("monkey_king_bar"), "");
  assert.equal(catalog.item("item_monkey_king_bar"), "金箍棒");
  assert.equal(catalog.asset("item", "monkey_king_bar"), "assets/catalog/item-monkey_king_bar.webp");
  assert.equal(legacy.item("monkey_king_bar"), "monkey king bar");
  assert.equal(legacy.asset("item", "item_monkey_king_bar"), "assets/item-monkey_king_bar.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
