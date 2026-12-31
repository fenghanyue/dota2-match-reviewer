// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_specialists_array"));
  assert.equal(labels.itemChoice("item_recipe_specialists_array"), false);
  assert.equal(labels.equipmentPriority("recipe_specialists_array"), 0);
  assert.equal(labels.purchaseNote("recipe_specialists_array"), "配方");
  assert.equal(catalog.item("item_recipe_specialists_array"), "图纸（行家阵列）");
  assert.equal(catalog.asset("item", "recipe_specialists_array"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_specialists_array"), "recipe specialists array");
  assert.equal(legacy.asset("item", "item_recipe_specialists_array"), "assets/item-recipe_specialists_array.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
