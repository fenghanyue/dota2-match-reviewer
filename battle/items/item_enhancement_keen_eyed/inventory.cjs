// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_keen_eyed"));
  assert.equal(labels.itemChoice("item_enhancement_keen_eyed"), true);
  assert.equal(labels.equipmentPriority("enhancement_keen_eyed"), 2);
  assert.equal(labels.purchaseNote("enhancement_keen_eyed"), "");
  assert.equal(catalog.item("item_enhancement_keen_eyed"), "犀利");
  assert.equal(catalog.asset("item", "enhancement_keen_eyed"), "assets/catalog/item-enhancement_keen_eyed.webp");
  assert.equal(legacy.item("enhancement_keen_eyed"), "enhancement keen eyed");
  assert.equal(legacy.asset("item", "item_enhancement_keen_eyed"), "assets/item-enhancement_keen_eyed.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
