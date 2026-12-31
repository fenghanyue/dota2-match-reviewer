// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_sheepstick"));
  assert.equal(labels.itemChoice("item_sheepstick"), true);
  assert.equal(labels.equipmentPriority("sheepstick"), 2);
  assert.equal(labels.purchaseNote("sheepstick"), "");
  assert.equal(catalog.item("item_sheepstick"), "邪恶镰刀");
  assert.equal(catalog.asset("item", "sheepstick"), "assets/catalog/item-sheepstick.webp");
  assert.equal(legacy.item("sheepstick"), "sheepstick");
  assert.equal(legacy.asset("item", "item_sheepstick"), "assets/item-sheepstick.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
