// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_armlet"));
  assert.equal(labels.itemChoice("item_recipe_armlet"), false);
  assert.equal(labels.equipmentPriority("recipe_armlet"), 0);
  assert.equal(labels.purchaseNote("recipe_armlet"), "配方");
  assert.equal(catalog.item("item_recipe_armlet"), "图纸（莫尔迪基安的臂章）");
  assert.equal(catalog.asset("item", "recipe_armlet"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_armlet"), "recipe armlet");
  assert.equal(legacy.asset("item", "item_recipe_armlet"), "assets/item-recipe_armlet.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
