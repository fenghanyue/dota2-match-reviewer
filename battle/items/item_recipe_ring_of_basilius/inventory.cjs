// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_ring_of_basilius"));
  assert.equal(labels.itemChoice("item_recipe_ring_of_basilius"), false);
  assert.equal(labels.equipmentPriority("recipe_ring_of_basilius"), 0);
  assert.equal(labels.purchaseNote("recipe_ring_of_basilius"), "配方");
  assert.equal(catalog.item("item_recipe_ring_of_basilius"), "图纸（王者之戒）");
  assert.equal(catalog.asset("item", "recipe_ring_of_basilius"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_ring_of_basilius"), "recipe ring of basilius");
  assert.equal(legacy.asset("item", "item_recipe_ring_of_basilius"), "assets/item-recipe_ring_of_basilius.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
