// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_helm_of_the_overlord"));
  assert.equal(labels.itemChoice("item_recipe_helm_of_the_overlord"), false);
  assert.equal(labels.equipmentPriority("recipe_helm_of_the_overlord"), 0);
  assert.equal(labels.purchaseNote("recipe_helm_of_the_overlord"), "配方");
  assert.equal(catalog.item("item_recipe_helm_of_the_overlord"), "图纸（统御头盔）");
  assert.equal(catalog.asset("item", "recipe_helm_of_the_overlord"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_helm_of_the_overlord"), "recipe helm of the overlord");
  assert.equal(legacy.asset("item", "item_recipe_helm_of_the_overlord"), "assets/item-recipe_helm_of_the_overlord.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
