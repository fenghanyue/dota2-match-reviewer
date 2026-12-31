// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_sphere"));
  assert.equal(labels.itemChoice("item_recipe_sphere"), false);
  assert.equal(labels.equipmentPriority("recipe_sphere"), 0);
  assert.equal(labels.purchaseNote("recipe_sphere"), "配方");
  assert.equal(catalog.item("item_recipe_sphere"), "图纸（林肯法球）");
  assert.equal(catalog.asset("item", "recipe_sphere"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_sphere"), "recipe sphere");
  assert.equal(legacy.asset("item", "item_recipe_sphere"), "assets/item-recipe_sphere.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
