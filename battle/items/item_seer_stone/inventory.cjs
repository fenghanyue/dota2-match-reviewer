// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_seer_stone"));
  assert.equal(labels.itemChoice("item_seer_stone"), true);
  assert.equal(labels.equipmentPriority("seer_stone"), 2);
  assert.equal(labels.purchaseNote("seer_stone"), "");
  assert.equal(catalog.item("item_seer_stone"), "先哲之石");
  assert.equal(catalog.asset("item", "seer_stone"), "assets/catalog/item-seer_stone.webp");
  assert.equal(legacy.item("seer_stone"), "seer stone");
  assert.equal(legacy.asset("item", "item_seer_stone"), "assets/item-seer_stone.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
