// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_soul_ring"));
  assert.equal(labels.itemChoice("item_recipe_soul_ring"), false);
  assert.equal(labels.equipmentPriority("recipe_soul_ring"), 0);
  assert.equal(labels.purchaseNote("recipe_soul_ring"), "配方");
  assert.equal(catalog.item("item_recipe_soul_ring"), "图纸（灵魂之戒）");
  assert.equal(catalog.asset("item", "recipe_soul_ring"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_soul_ring"), "recipe soul ring");
  assert.equal(legacy.asset("item", "item_recipe_soul_ring"), "assets/item-recipe_soul_ring.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
