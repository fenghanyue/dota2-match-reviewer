// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_eternal_shroud"));
  assert.equal(labels.itemChoice("item_recipe_eternal_shroud"), false);
  assert.equal(labels.equipmentPriority("recipe_eternal_shroud"), 0);
  assert.equal(labels.purchaseNote("recipe_eternal_shroud"), "配方");
  assert.equal(catalog.item("item_recipe_eternal_shroud"), "图纸（永世法衣）");
  assert.equal(catalog.asset("item", "recipe_eternal_shroud"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_eternal_shroud"), "recipe eternal shroud");
  assert.equal(legacy.asset("item", "item_recipe_eternal_shroud"), "assets/item-recipe_eternal_shroud.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
