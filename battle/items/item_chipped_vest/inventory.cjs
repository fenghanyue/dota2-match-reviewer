// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_chipped_vest"));
  assert.equal(labels.itemChoice("item_chipped_vest"), true);
  assert.equal(labels.equipmentPriority("chipped_vest"), 2);
  assert.equal(labels.purchaseNote("chipped_vest"), "");
  assert.equal(catalog.item("item_chipped_vest"), "碎裂背心");
  assert.equal(catalog.asset("item", "chipped_vest"), "assets/catalog/item-chipped_vest.webp");
  assert.equal(legacy.item("chipped_vest"), "chipped vest");
  assert.equal(legacy.asset("item", "item_chipped_vest"), "assets/item-chipped_vest.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
