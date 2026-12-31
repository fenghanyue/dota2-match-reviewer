// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_ancient_janggo"));
  assert.equal(labels.itemChoice("item_recipe_ancient_janggo"), false);
  assert.equal(labels.equipmentPriority("recipe_ancient_janggo"), 0);
  assert.equal(labels.purchaseNote("recipe_ancient_janggo"), "配方");
  assert.equal(catalog.item("item_recipe_ancient_janggo"), "图纸（韧鼓）");
  assert.equal(catalog.asset("item", "recipe_ancient_janggo"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_ancient_janggo"), "recipe ancient janggo");
  assert.equal(legacy.asset("item", "item_recipe_ancient_janggo"), "assets/item-recipe_ancient_janggo.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
