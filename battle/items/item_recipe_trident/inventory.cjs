// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_trident"));
  assert.equal(labels.itemChoice("item_recipe_trident"), false);
  assert.equal(labels.equipmentPriority("recipe_trident"), 0);
  assert.equal(labels.purchaseNote("recipe_trident"), "配方");
  assert.equal(catalog.item("item_recipe_trident"), "图纸（三元重戟）");
  assert.equal(catalog.asset("item", "recipe_trident"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_trident"), "recipe trident");
  assert.equal(legacy.asset("item", "item_recipe_trident"), "assets/item-recipe_trident.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
