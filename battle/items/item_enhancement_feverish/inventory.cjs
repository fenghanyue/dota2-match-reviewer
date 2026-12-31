// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_feverish"));
  assert.equal(labels.itemChoice("item_enhancement_feverish"), true);
  assert.equal(labels.equipmentPriority("enhancement_feverish"), 2);
  assert.equal(labels.purchaseNote("enhancement_feverish"), "");
  assert.equal(catalog.item("item_enhancement_feverish"), "狂热");
  assert.equal(catalog.asset("item", "enhancement_feverish"), "assets/catalog/item-enhancement_feverish.webp");
  assert.equal(legacy.item("enhancement_feverish"), "enhancement feverish");
  assert.equal(legacy.asset("item", "item_enhancement_feverish"), "assets/item-enhancement_feverish.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
