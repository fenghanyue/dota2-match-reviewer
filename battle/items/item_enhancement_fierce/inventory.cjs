// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_fierce"));
  assert.equal(labels.itemChoice("item_enhancement_fierce"), true);
  assert.equal(labels.equipmentPriority("enhancement_fierce"), 2);
  assert.equal(labels.purchaseNote("enhancement_fierce"), "");
  assert.equal(catalog.item("item_enhancement_fierce"), "凶猛");
  assert.equal(catalog.asset("item", "enhancement_fierce"), "assets/catalog/item-enhancement_fierce.webp");
  assert.equal(legacy.item("enhancement_fierce"), "enhancement fierce");
  assert.equal(legacy.asset("item", "item_enhancement_fierce"), "assets/item-enhancement_fierce.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
