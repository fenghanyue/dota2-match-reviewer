// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_vanguard"));
  assert.equal(labels.itemChoice("item_vanguard"), true);
  assert.equal(labels.equipmentPriority("vanguard"), 2);
  assert.equal(labels.purchaseNote("vanguard"), "");
  assert.equal(catalog.item("item_vanguard"), "先锋盾");
  assert.equal(catalog.asset("item", "vanguard"), "assets/catalog/item-vanguard.webp");
  assert.equal(legacy.item("vanguard"), "vanguard");
  assert.equal(legacy.asset("item", "item_vanguard"), "assets/item-vanguard.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
