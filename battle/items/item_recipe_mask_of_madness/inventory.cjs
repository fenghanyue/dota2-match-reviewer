// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_mask_of_madness"));
  assert.equal(labels.itemChoice("item_recipe_mask_of_madness"), false);
  assert.equal(labels.equipmentPriority("recipe_mask_of_madness"), 0);
  assert.equal(labels.purchaseNote("recipe_mask_of_madness"), "配方");
  assert.equal(catalog.item("item_recipe_mask_of_madness"), "图纸（疯狂面具）");
  assert.equal(catalog.asset("item", "recipe_mask_of_madness"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_mask_of_madness"), "recipe mask of madness");
  assert.equal(legacy.asset("item", "item_recipe_mask_of_madness"), "assets/item-recipe_mask_of_madness.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
