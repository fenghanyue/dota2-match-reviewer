// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_crellas_crozier"));
  assert.equal(labels.itemChoice("item_recipe_crellas_crozier"), false);
  assert.equal(labels.equipmentPriority("recipe_crellas_crozier"), 0);
  assert.equal(labels.purchaseNote("recipe_crellas_crozier"), "配方");
  assert.equal(catalog.item("item_recipe_crellas_crozier"), "图纸（克莱拉牧杖）");
  assert.equal(catalog.asset("item", "recipe_crellas_crozier"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_crellas_crozier"), "recipe crellas crozier");
  assert.equal(legacy.asset("item", "item_recipe_crellas_crozier"), "assets/item-recipe_crellas_crozier.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
