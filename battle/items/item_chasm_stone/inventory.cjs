// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_chasm_stone"));
  assert.equal(labels.itemChoice("item_chasm_stone"), true);
  assert.equal(labels.equipmentPriority("chasm_stone"), 2);
  assert.equal(labels.purchaseNote("chasm_stone"), "");
  assert.equal(catalog.item("item_chasm_stone"), "裂隙之石");
  assert.equal(catalog.asset("item", "chasm_stone"), "assets/catalog/item-chasm_stone.webp");
  assert.equal(legacy.item("chasm_stone"), "chasm stone");
  assert.equal(legacy.asset("item", "item_chasm_stone"), "assets/item-chasm_stone.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
