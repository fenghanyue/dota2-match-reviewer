// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ring_of_protection"));
  assert.equal(labels.itemChoice("item_ring_of_protection"), true);
  assert.equal(labels.equipmentPriority("ring_of_protection"), 1);
  assert.equal(labels.purchaseNote("ring_of_protection"), "");
  assert.equal(catalog.item("item_ring_of_protection"), "守护指环");
  assert.equal(catalog.asset("item", "ring_of_protection"), "assets/catalog/item-ring_of_protection.webp");
  assert.equal(legacy.item("ring_of_protection"), "ring of protection");
  assert.equal(legacy.asset("item", "item_ring_of_protection"), "assets/item-ring_of_protection.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
