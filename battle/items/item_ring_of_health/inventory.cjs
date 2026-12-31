// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ring_of_health"));
  assert.equal(labels.itemChoice("item_ring_of_health"), true);
  assert.equal(labels.equipmentPriority("ring_of_health"), 1);
  assert.equal(labels.purchaseNote("ring_of_health"), "");
  assert.equal(catalog.item("item_ring_of_health"), "治疗指环");
  assert.equal(catalog.asset("item", "ring_of_health"), "assets/catalog/item-ring_of_health.webp");
  assert.equal(legacy.item("ring_of_health"), "ring of health");
  assert.equal(legacy.asset("item", "item_ring_of_health"), "assets/item-ring_of_health.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
