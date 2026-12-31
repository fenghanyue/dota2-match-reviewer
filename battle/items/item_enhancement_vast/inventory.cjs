// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_vast"));
  assert.equal(labels.itemChoice("item_enhancement_vast"), true);
  assert.equal(labels.equipmentPriority("enhancement_vast"), 2);
  assert.equal(labels.purchaseNote("enhancement_vast"), "");
  assert.equal(catalog.item("item_enhancement_vast"), "高远");
  assert.equal(catalog.asset("item", "enhancement_vast"), "assets/catalog/item-enhancement_vast.webp");
  assert.equal(legacy.item("enhancement_vast"), "enhancement vast");
  assert.equal(legacy.asset("item", "item_enhancement_vast"), "assets/item-enhancement_vast.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
