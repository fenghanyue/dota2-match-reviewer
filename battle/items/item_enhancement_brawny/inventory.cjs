// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_brawny"));
  assert.equal(labels.itemChoice("item_enhancement_brawny"), true);
  assert.equal(labels.equipmentPriority("enhancement_brawny"), 2);
  assert.equal(labels.purchaseNote("enhancement_brawny"), "");
  assert.equal(catalog.item("item_enhancement_brawny"), "壮实");
  assert.equal(catalog.asset("item", "enhancement_brawny"), "assets/catalog/item-enhancement_brawny.webp");
  assert.equal(legacy.item("enhancement_brawny"), "enhancement brawny");
  assert.equal(legacy.asset("item", "item_enhancement_brawny"), "assets/item-enhancement_brawny.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
