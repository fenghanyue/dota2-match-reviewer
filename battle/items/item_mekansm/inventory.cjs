// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_mekansm"));
  assert.equal(labels.itemChoice("item_mekansm"), true);
  assert.equal(labels.equipmentPriority("mekansm"), 2);
  assert.equal(labels.purchaseNote("mekansm"), "");
  assert.equal(catalog.item("item_mekansm"), "梅肯斯姆");
  assert.equal(catalog.asset("item", "mekansm"), "assets/catalog/item-mekansm.webp");
  assert.equal(legacy.item("mekansm"), "mekansm");
  assert.equal(legacy.asset("item", "item_mekansm"), "assets/item-mekansm.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
