// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_bloodstone"));
  assert.equal(labels.itemChoice("item_recipe_bloodstone"), false);
  assert.equal(labels.equipmentPriority("recipe_bloodstone"), 0);
  assert.equal(labels.purchaseNote("recipe_bloodstone"), "配方");
  assert.equal(catalog.item("item_recipe_bloodstone"), "图纸（血精石）");
  assert.equal(catalog.asset("item", "recipe_bloodstone"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_bloodstone"), "recipe bloodstone");
  assert.equal(legacy.asset("item", "item_recipe_bloodstone"), "assets/item-recipe_bloodstone.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
