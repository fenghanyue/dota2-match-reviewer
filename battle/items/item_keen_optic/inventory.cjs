// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_keen_optic"));
  assert.equal(labels.itemChoice("item_keen_optic"), true);
  assert.equal(labels.equipmentPriority("keen_optic"), 2);
  assert.equal(labels.purchaseNote("keen_optic"), "");
  assert.equal(catalog.item("item_keen_optic"), "基恩镜片");
  assert.equal(catalog.asset("item", "keen_optic"), "assets/catalog/item-keen_optic.webp");
  assert.equal(legacy.item("keen_optic"), "keen optic");
  assert.equal(legacy.asset("item", "item_keen_optic"), "assets/item-keen_optic.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
