// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_nether_shawl"));
  assert.equal(labels.itemChoice("item_nether_shawl"), true);
  assert.equal(labels.equipmentPriority("nether_shawl"), 2);
  assert.equal(labels.purchaseNote("nether_shawl"), "");
  assert.equal(catalog.item("item_nether_shawl"), "幽冥披巾");
  assert.equal(catalog.asset("item", "nether_shawl"), "assets/catalog/item-nether_shawl.webp");
  assert.equal(legacy.item("nether_shawl"), "nether shawl");
  assert.equal(legacy.asset("item", "item_nether_shawl"), "assets/item-nether_shawl.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
