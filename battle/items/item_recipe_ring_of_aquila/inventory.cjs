// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_ring_of_aquila"));
  assert.equal(labels.itemChoice("item_recipe_ring_of_aquila"), false);
  assert.equal(labels.equipmentPriority("recipe_ring_of_aquila"), 0);
  assert.equal(labels.purchaseNote("recipe_ring_of_aquila"), "配方");
  assert.equal(catalog.item("item_recipe_ring_of_aquila"), "recipe ring of aquila");
  assert.equal(catalog.asset("item", "recipe_ring_of_aquila"), null);
  assert.equal(legacy.item("recipe_ring_of_aquila"), "recipe ring of aquila");
  assert.equal(legacy.asset("item", "item_recipe_ring_of_aquila"), "assets/item-recipe_ring_of_aquila.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
