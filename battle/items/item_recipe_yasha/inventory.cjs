// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_yasha"));
  assert.equal(labels.itemChoice("item_recipe_yasha"), false);
  assert.equal(labels.equipmentPriority("recipe_yasha"), 0);
  assert.equal(labels.purchaseNote("recipe_yasha"), "配方");
  assert.equal(catalog.item("item_recipe_yasha"), "图纸（夜叉）");
  assert.equal(catalog.asset("item", "recipe_yasha"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_yasha"), "recipe yasha");
  assert.equal(legacy.asset("item", "item_recipe_yasha"), "assets/item-recipe_yasha.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
