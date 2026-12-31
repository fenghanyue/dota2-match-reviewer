// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_brick"));
  assert.equal(labels.itemChoice("item_brick"), true);
  assert.equal(labels.equipmentPriority("brick"), 2);
  assert.equal(labels.purchaseNote("brick"), "");
  assert.equal(catalog.item("item_brick"), "板砖");
  assert.equal(catalog.asset("item", "brick"), "assets/catalog/item-brick.webp");
  assert.equal(legacy.item("brick"), "brick");
  assert.equal(legacy.asset("item", "item_brick"), "assets/item-brick.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
