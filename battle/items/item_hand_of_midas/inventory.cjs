// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_hand_of_midas"));
  assert.equal(labels.itemChoice("item_hand_of_midas"), true);
  assert.equal(labels.equipmentPriority("hand_of_midas"), 2);
  assert.equal(labels.purchaseNote("hand_of_midas"), "");
  assert.equal(catalog.item("item_hand_of_midas"), "迈达斯之手");
  assert.equal(catalog.asset("item", "hand_of_midas"), "assets/catalog/item-hand_of_midas.webp");
  assert.equal(legacy.item("hand_of_midas"), "hand of midas");
  assert.equal(legacy.asset("item", "item_hand_of_midas"), "assets/item-hand_of_midas.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
