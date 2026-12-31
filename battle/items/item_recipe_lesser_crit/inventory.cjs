// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_lesser_crit"));
  assert.equal(labels.itemChoice("item_recipe_lesser_crit"), false);
  assert.equal(labels.equipmentPriority("recipe_lesser_crit"), 0);
  assert.equal(labels.purchaseNote("recipe_lesser_crit"), "配方");
  assert.equal(catalog.item("item_recipe_lesser_crit"), "图纸（水晶剑）");
  assert.equal(catalog.asset("item", "recipe_lesser_crit"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_lesser_crit"), "recipe lesser crit");
  assert.equal(legacy.asset("item", "item_recipe_lesser_crit"), "assets/item-recipe_lesser_crit.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
