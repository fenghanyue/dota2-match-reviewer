// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_crude"));
  assert.equal(labels.itemChoice("item_enhancement_crude"), true);
  assert.equal(labels.equipmentPriority("enhancement_crude"), 2);
  assert.equal(labels.purchaseNote("enhancement_crude"), "");
  assert.equal(catalog.item("item_enhancement_crude"), "粗暴");
  assert.equal(catalog.asset("item", "enhancement_crude"), "assets/catalog/item-enhancement_crude.webp");
  assert.equal(legacy.item("enhancement_crude"), "enhancement crude");
  assert.equal(legacy.asset("item", "item_enhancement_crude"), "assets/item-enhancement_crude.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
