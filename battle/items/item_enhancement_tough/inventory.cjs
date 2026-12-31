// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_tough"));
  assert.equal(labels.itemChoice("item_enhancement_tough"), true);
  assert.equal(labels.equipmentPriority("enhancement_tough"), 2);
  assert.equal(labels.purchaseNote("enhancement_tough"), "");
  assert.equal(catalog.item("item_enhancement_tough"), "坚强");
  assert.equal(catalog.asset("item", "enhancement_tough"), "assets/catalog/item-enhancement_tough.webp");
  assert.equal(legacy.item("enhancement_tough"), "enhancement tough");
  assert.equal(legacy.asset("item", "item_enhancement_tough"), "assets/item-enhancement_tough.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
