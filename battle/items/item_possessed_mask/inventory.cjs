// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_possessed_mask"));
  assert.equal(labels.itemChoice("item_possessed_mask"), true);
  assert.equal(labels.equipmentPriority("possessed_mask"), 2);
  assert.equal(labels.purchaseNote("possessed_mask"), "");
  assert.equal(catalog.item("item_possessed_mask"), "附魂面具");
  assert.equal(catalog.asset("item", "possessed_mask"), "assets/catalog/item-possessed_mask.webp");
  assert.equal(legacy.item("possessed_mask"), "possessed mask");
  assert.equal(legacy.asset("item", "item_possessed_mask"), "assets/item-possessed_mask.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
