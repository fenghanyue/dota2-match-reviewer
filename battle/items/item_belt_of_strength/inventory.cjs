// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_belt_of_strength"));
  assert.equal(labels.itemChoice("item_belt_of_strength"), true);
  assert.equal(labels.equipmentPriority("belt_of_strength"), 1);
  assert.equal(labels.purchaseNote("belt_of_strength"), "");
  assert.equal(catalog.item("item_belt_of_strength"), "力量腰带");
  assert.equal(catalog.asset("item", "belt_of_strength"), "assets/catalog/item-belt_of_strength.webp");
  assert.equal(legacy.item("belt_of_strength"), "belt of strength");
  assert.equal(legacy.asset("item", "item_belt_of_strength"), "assets/item-belt_of_strength.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
