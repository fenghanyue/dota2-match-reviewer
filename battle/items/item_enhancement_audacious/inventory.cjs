// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_audacious"));
  assert.equal(labels.itemChoice("item_enhancement_audacious"), true);
  assert.equal(labels.equipmentPriority("enhancement_audacious"), 2);
  assert.equal(labels.purchaseNote("enhancement_audacious"), "");
  assert.equal(catalog.item("item_enhancement_audacious"), "冒险");
  assert.equal(catalog.asset("item", "enhancement_audacious"), "assets/catalog/item-enhancement_audacious.webp");
  assert.equal(legacy.item("enhancement_audacious"), "enhancement audacious");
  assert.equal(legacy.asset("item", "item_enhancement_audacious"), "assets/item-enhancement_audacious.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
