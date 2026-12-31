// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_bfury"));
  assert.equal(labels.itemChoice("item_bfury"), true);
  assert.equal(labels.equipmentPriority("bfury"), 2);
  assert.equal(labels.purchaseNote("bfury"), "");
  assert.equal(catalog.item("item_bfury"), "狂战斧");
  assert.equal(catalog.asset("item", "bfury"), "assets/catalog/item-bfury.webp");
  assert.equal(legacy.item("bfury"), "bfury");
  assert.equal(legacy.asset("item", "item_bfury"), "assets/item-bfury.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
