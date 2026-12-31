// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_boundless"));
  assert.equal(labels.itemChoice("item_enhancement_boundless"), true);
  assert.equal(labels.equipmentPriority("enhancement_boundless"), 2);
  assert.equal(labels.purchaseNote("enhancement_boundless"), "");
  assert.equal(catalog.item("item_enhancement_boundless"), "无边");
  assert.equal(catalog.asset("item", "enhancement_boundless"), "assets/catalog/item-enhancement_boundless.webp");
  assert.equal(legacy.item("enhancement_boundless"), "enhancement boundless");
  assert.equal(legacy.asset("item", "item_enhancement_boundless"), "assets/item-enhancement_boundless.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
