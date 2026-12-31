// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_medallion_of_courage"));
  assert.equal(labels.itemChoice("item_recipe_medallion_of_courage"), false);
  assert.equal(labels.equipmentPriority("recipe_medallion_of_courage"), 0);
  assert.equal(labels.purchaseNote("recipe_medallion_of_courage"), "配方");
  assert.equal(catalog.item("item_recipe_medallion_of_courage"), "图纸（勇气勋章）");
  assert.equal(catalog.asset("item", "recipe_medallion_of_courage"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_medallion_of_courage"), "recipe medallion of courage");
  assert.equal(legacy.asset("item", "item_recipe_medallion_of_courage"), "assets/item-recipe_medallion_of_courage.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
