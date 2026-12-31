// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_lotus_orb"));
  assert.equal(labels.itemChoice("item_lotus_orb"), true);
  assert.equal(labels.equipmentPriority("lotus_orb"), 2);
  assert.equal(labels.purchaseNote("lotus_orb"), "");
  assert.equal(catalog.item("item_lotus_orb"), "清莲宝珠");
  assert.equal(catalog.asset("item", "lotus_orb"), "assets/catalog/item-lotus_orb.webp");
  assert.equal(legacy.item("lotus_orb"), "lotus orb");
  assert.equal(legacy.asset("item", "item_lotus_orb"), "assets/item-lotus_orb.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
