// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_sange_and_yasha"));
  assert.equal(labels.itemChoice("item_recipe_sange_and_yasha"), false);
  assert.equal(labels.equipmentPriority("recipe_sange_and_yasha"), 0);
  assert.equal(labels.purchaseNote("recipe_sange_and_yasha"), "配方");
  assert.equal(catalog.item("item_recipe_sange_and_yasha"), "图纸（散夜对剑）");
  assert.equal(catalog.asset("item", "recipe_sange_and_yasha"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_sange_and_yasha"), "recipe sange and yasha");
  assert.equal(legacy.asset("item", "item_recipe_sange_and_yasha"), "assets/item-recipe_sange_and_yasha.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
