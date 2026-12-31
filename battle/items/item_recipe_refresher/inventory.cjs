// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_refresher"));
  assert.equal(labels.itemChoice("item_recipe_refresher"), false);
  assert.equal(labels.equipmentPriority("recipe_refresher"), 0);
  assert.equal(labels.purchaseNote("recipe_refresher"), "配方");
  assert.equal(catalog.item("item_recipe_refresher"), "图纸（刷新球）");
  assert.equal(catalog.asset("item", "recipe_refresher"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_refresher"), "recipe refresher");
  assert.equal(legacy.asset("item", "item_recipe_refresher"), "assets/item-recipe_refresher.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
