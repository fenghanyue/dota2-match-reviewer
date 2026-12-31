// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_manic"));
  assert.equal(labels.itemChoice("item_enhancement_manic"), true);
  assert.equal(labels.equipmentPriority("enhancement_manic"), 2);
  assert.equal(labels.purchaseNote("enhancement_manic"), "");
  assert.equal(catalog.item("item_enhancement_manic"), "癫狂");
  assert.equal(catalog.asset("item", "enhancement_manic"), "assets/catalog/item-enhancement_manic.webp");
  assert.equal(legacy.item("enhancement_manic"), "enhancement manic");
  assert.equal(legacy.asset("item", "item_enhancement_manic"), "assets/item-enhancement_manic.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
