// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_hyperstone"));
  assert.equal(labels.itemChoice("item_hyperstone"), true);
  assert.equal(labels.equipmentPriority("hyperstone"), 1);
  assert.equal(labels.purchaseNote("hyperstone"), "");
  assert.equal(catalog.item("item_hyperstone"), "振奋宝石");
  assert.equal(catalog.asset("item", "hyperstone"), "assets/catalog/item-hyperstone.webp");
  assert.equal(legacy.item("hyperstone"), "hyperstone");
  assert.equal(legacy.asset("item", "item_hyperstone"), "assets/item-hyperstone.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
