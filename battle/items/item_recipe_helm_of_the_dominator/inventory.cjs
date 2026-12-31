// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_helm_of_the_dominator"));
  assert.equal(labels.itemChoice("item_recipe_helm_of_the_dominator"), false);
  assert.equal(labels.equipmentPriority("recipe_helm_of_the_dominator"), 0);
  assert.equal(labels.purchaseNote("recipe_helm_of_the_dominator"), "配方");
  assert.equal(catalog.item("item_recipe_helm_of_the_dominator"), "图纸（支配头盔）");
  assert.equal(catalog.asset("item", "recipe_helm_of_the_dominator"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_helm_of_the_dominator"), "recipe helm of the dominator");
  assert.equal(legacy.asset("item", "item_recipe_helm_of_the_dominator"), "assets/item-recipe_helm_of_the_dominator.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
