// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_pipe"));
  assert.equal(labels.itemChoice("item_recipe_pipe"), false);
  assert.equal(labels.equipmentPriority("recipe_pipe"), 0);
  assert.equal(labels.purchaseNote("recipe_pipe"), "配方");
  assert.equal(catalog.item("item_recipe_pipe"), "图纸（洞察烟斗）");
  assert.equal(catalog.asset("item", "recipe_pipe"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_pipe"), "recipe pipe");
  assert.equal(legacy.asset("item", "item_recipe_pipe"), "assets/item-recipe_pipe.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
