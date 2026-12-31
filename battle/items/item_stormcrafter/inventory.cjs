// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_stormcrafter"));
  assert.equal(labels.itemChoice("item_stormcrafter"), true);
  assert.equal(labels.equipmentPriority("stormcrafter"), 2);
  assert.equal(labels.purchaseNote("stormcrafter"), "");
  assert.equal(catalog.item("item_stormcrafter"), "风暴宝器");
  assert.equal(catalog.asset("item", "stormcrafter"), "assets/catalog/item-stormcrafter.webp");
  assert.equal(legacy.item("stormcrafter"), "stormcrafter");
  assert.equal(legacy.asset("item", "item_stormcrafter"), "assets/item-stormcrafter.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
