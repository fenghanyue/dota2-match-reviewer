// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_gungir"));
  assert.equal(labels.itemChoice("item_gungir"), true);
  assert.equal(labels.equipmentPriority("gungir"), 2);
  assert.equal(labels.purchaseNote("gungir"), "");
  assert.equal(catalog.item("item_gungir"), "缚灵索");
  assert.equal(catalog.asset("item", "gungir"), "assets/catalog/item-gungir.webp");
  assert.equal(legacy.item("gungir"), "gungir");
  assert.equal(legacy.asset("item", "item_gungir"), "assets/item-gungir.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
