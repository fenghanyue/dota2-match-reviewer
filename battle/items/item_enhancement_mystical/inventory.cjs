// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_mystical"));
  assert.equal(labels.itemChoice("item_enhancement_mystical"), true);
  assert.equal(labels.equipmentPriority("enhancement_mystical"), 2);
  assert.equal(labels.purchaseNote("enhancement_mystical"), "");
  assert.equal(catalog.item("item_enhancement_mystical"), "神秘");
  assert.equal(catalog.asset("item", "enhancement_mystical"), "assets/catalog/item-enhancement_mystical.webp");
  assert.equal(legacy.item("enhancement_mystical"), "enhancement mystical");
  assert.equal(legacy.asset("item", "item_enhancement_mystical"), "assets/item-enhancement_mystical.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
