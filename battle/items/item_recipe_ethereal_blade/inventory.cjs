// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_ethereal_blade"));
  assert.equal(labels.itemChoice("item_recipe_ethereal_blade"), false);
  assert.equal(labels.equipmentPriority("recipe_ethereal_blade"), 0);
  assert.equal(labels.purchaseNote("recipe_ethereal_blade"), "配方");
  assert.equal(catalog.item("item_recipe_ethereal_blade"), "图纸（虚灵之刃）");
  assert.equal(catalog.asset("item", "recipe_ethereal_blade"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_ethereal_blade"), "recipe ethereal blade");
  assert.equal(legacy.asset("item", "item_recipe_ethereal_blade"), "assets/item-recipe_ethereal_blade.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
