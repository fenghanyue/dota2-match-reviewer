// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_basher"));
  assert.equal(labels.itemChoice("item_recipe_basher"), false);
  assert.equal(labels.equipmentPriority("recipe_basher"), 0);
  assert.equal(labels.purchaseNote("recipe_basher"), "配方");
  assert.equal(catalog.item("item_recipe_basher"), "图纸（碎颅锤）");
  assert.equal(catalog.asset("item", "recipe_basher"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_basher"), "recipe basher");
  assert.equal(legacy.asset("item", "item_recipe_basher"), "assets/item-recipe_basher.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
