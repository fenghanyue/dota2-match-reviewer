// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_soul_booster"));
  assert.equal(labels.itemChoice("item_recipe_soul_booster"), false);
  assert.equal(labels.equipmentPriority("recipe_soul_booster"), 0);
  assert.equal(labels.purchaseNote("recipe_soul_booster"), "配方");
  assert.equal(catalog.item("item_recipe_soul_booster"), "图纸（振魂石）");
  assert.equal(catalog.asset("item", "recipe_soul_booster"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_soul_booster"), "recipe soul booster");
  assert.equal(legacy.asset("item", "item_recipe_soul_booster"), "assets/item-recipe_soul_booster.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
