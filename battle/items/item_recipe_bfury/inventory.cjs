// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_bfury"));
  assert.equal(labels.itemChoice("item_recipe_bfury"), false);
  assert.equal(labels.equipmentPriority("recipe_bfury"), 0);
  assert.equal(labels.purchaseNote("recipe_bfury"), "配方");
  assert.equal(catalog.item("item_recipe_bfury"), "图纸（狂战斧）");
  assert.equal(catalog.asset("item", "recipe_bfury"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_bfury"), "recipe bfury");
  assert.equal(legacy.asset("item", "item_recipe_bfury"), "assets/item-recipe_bfury.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
