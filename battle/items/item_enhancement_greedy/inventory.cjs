// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_greedy"));
  assert.equal(labels.itemChoice("item_enhancement_greedy"), true);
  assert.equal(labels.equipmentPriority("enhancement_greedy"), 2);
  assert.equal(labels.purchaseNote("enhancement_greedy"), "");
  assert.equal(catalog.item("item_enhancement_greedy"), "贪婪");
  assert.equal(catalog.asset("item", "enhancement_greedy"), "assets/catalog/item-enhancement_greedy.webp");
  assert.equal(legacy.item("enhancement_greedy"), "enhancement greedy");
  assert.equal(legacy.asset("item", "item_enhancement_greedy"), "assets/item-enhancement_greedy.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
