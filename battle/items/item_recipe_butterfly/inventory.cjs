// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_butterfly"));
  assert.equal(labels.itemChoice("item_recipe_butterfly"), false);
  assert.equal(labels.equipmentPriority("recipe_butterfly"), 0);
  assert.equal(labels.purchaseNote("recipe_butterfly"), "配方");
  assert.equal(catalog.item("item_recipe_butterfly"), "图纸（蝴蝶）");
  assert.equal(catalog.asset("item", "recipe_butterfly"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_butterfly"), "recipe butterfly");
  assert.equal(legacy.asset("item", "item_recipe_butterfly"), "assets/item-recipe_butterfly.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
