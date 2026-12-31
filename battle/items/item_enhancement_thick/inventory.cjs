// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_thick"));
  assert.equal(labels.itemChoice("item_enhancement_thick"), true);
  assert.equal(labels.equipmentPriority("enhancement_thick"), 2);
  assert.equal(labels.purchaseNote("enhancement_thick"), "");
  assert.equal(catalog.item("item_enhancement_thick"), "厚重");
  assert.equal(catalog.asset("item", "enhancement_thick"), "assets/catalog/item-enhancement_thick.webp");
  assert.equal(legacy.item("enhancement_thick"), "enhancement thick");
  assert.equal(legacy.asset("item", "item_enhancement_thick"), "assets/item-enhancement_thick.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
