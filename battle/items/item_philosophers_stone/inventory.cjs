// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_philosophers_stone"));
  assert.equal(labels.itemChoice("item_philosophers_stone"), true);
  assert.equal(labels.equipmentPriority("philosophers_stone"), 2);
  assert.equal(labels.purchaseNote("philosophers_stone"), "");
  assert.equal(catalog.item("item_philosophers_stone"), "贤者石");
  assert.equal(catalog.asset("item", "philosophers_stone"), "assets/catalog/item-philosophers_stone.webp");
  assert.equal(legacy.item("philosophers_stone"), "philosophers stone");
  assert.equal(legacy.asset("item", "item_philosophers_stone"), "assets/item-philosophers_stone.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
