// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_hand_of_midas"));
  assert.equal(labels.itemChoice("item_recipe_hand_of_midas"), false);
  assert.equal(labels.equipmentPriority("recipe_hand_of_midas"), 0);
  assert.equal(labels.purchaseNote("recipe_hand_of_midas"), "配方");
  assert.equal(catalog.item("item_recipe_hand_of_midas"), "图纸（迈达斯之手）");
  assert.equal(catalog.asset("item", "recipe_hand_of_midas"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_hand_of_midas"), "recipe hand of midas");
  assert.equal(legacy.asset("item", "item_recipe_hand_of_midas"), "assets/item-recipe_hand_of_midas.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
