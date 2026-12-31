// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_boots_of_bearing"));
  assert.equal(labels.itemChoice("item_recipe_boots_of_bearing"), false);
  assert.equal(labels.equipmentPriority("recipe_boots_of_bearing"), 0);
  assert.equal(labels.purchaseNote("recipe_boots_of_bearing"), "配方");
  assert.equal(catalog.item("item_recipe_boots_of_bearing"), "图纸（宽容之靴）");
  assert.equal(catalog.asset("item", "recipe_boots_of_bearing"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_boots_of_bearing"), "recipe boots of bearing");
  assert.equal(legacy.asset("item", "item_recipe_boots_of_bearing"), "assets/item-recipe_boots_of_bearing.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
