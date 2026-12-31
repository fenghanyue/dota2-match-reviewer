// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_sange"));
  assert.equal(labels.itemChoice("item_recipe_sange"), false);
  assert.equal(labels.equipmentPriority("recipe_sange"), 0);
  assert.equal(labels.purchaseNote("recipe_sange"), "配方");
  assert.equal(catalog.item("item_recipe_sange"), "图纸（散华）");
  assert.equal(catalog.asset("item", "recipe_sange"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_sange"), "recipe sange");
  assert.equal(legacy.asset("item", "item_recipe_sange"), "assets/item-recipe_sange.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
