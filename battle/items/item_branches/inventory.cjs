// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_branches"));
  assert.equal(labels.itemChoice("item_branches"), true);
  assert.equal(labels.equipmentPriority("branches"), 1);
  assert.equal(labels.purchaseNote("branches"), "");
  assert.equal(catalog.item("item_branches"), "铁树枝干");
  assert.equal(catalog.asset("item", "branches"), "assets/catalog/item-branches.webp");
  assert.equal(legacy.item("branches"), "铁树枝干");
  assert.equal(legacy.asset("item", "item_branches"), "assets/item-branches.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
