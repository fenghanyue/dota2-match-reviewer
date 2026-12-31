// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_devastator"));
  assert.equal(labels.itemChoice("item_recipe_devastator"), false);
  assert.equal(labels.equipmentPriority("recipe_devastator"), 0);
  assert.equal(labels.purchaseNote("recipe_devastator"), "配方");
  assert.equal(catalog.item("item_recipe_devastator"), "图纸（圣斧）");
  assert.equal(catalog.asset("item", "recipe_devastator"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_devastator"), "recipe devastator");
  assert.equal(legacy.asset("item", "item_recipe_devastator"), "assets/item-recipe_devastator.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
