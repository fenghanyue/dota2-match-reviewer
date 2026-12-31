// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_weighted_dice"));
  assert.equal(labels.itemChoice("item_weighted_dice"), true);
  assert.equal(labels.equipmentPriority("weighted_dice"), 2);
  assert.equal(labels.purchaseNote("weighted_dice"), "");
  assert.equal(catalog.item("item_weighted_dice"), "加重骰子");
  assert.equal(catalog.asset("item", "weighted_dice"), "assets/catalog/item-weighted_dice.webp");
  assert.equal(legacy.item("weighted_dice"), "weighted dice");
  assert.equal(legacy.asset("item", "item_weighted_dice"), "assets/item-weighted_dice.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
