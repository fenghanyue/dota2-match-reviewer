// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_shawl"));
  assert.equal(labels.itemChoice("item_shawl"), true);
  assert.equal(labels.equipmentPriority("shawl"), 2);
  assert.equal(labels.purchaseNote("shawl"), "");
  assert.equal(catalog.item("item_shawl"), "披巾");
  assert.equal(catalog.asset("item", "shawl"), "assets/catalog/item-shawl.webp");
  assert.equal(legacy.item("shawl"), "shawl");
  assert.equal(legacy.asset("item", "item_shawl"), "assets/item-shawl.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
