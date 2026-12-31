// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_sheepstick"));
  assert.equal(labels.itemChoice("item_recipe_sheepstick"), false);
  assert.equal(labels.equipmentPriority("recipe_sheepstick"), 0);
  assert.equal(labels.purchaseNote("recipe_sheepstick"), "配方");
  assert.equal(catalog.item("item_recipe_sheepstick"), "图纸（邪恶镰刀）");
  assert.equal(catalog.asset("item", "recipe_sheepstick"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_sheepstick"), "recipe sheepstick");
  assert.equal(legacy.asset("item", "item_recipe_sheepstick"), "assets/item-recipe_sheepstick.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
