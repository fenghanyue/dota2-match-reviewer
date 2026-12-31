// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_radiance"));
  assert.equal(labels.itemChoice("item_recipe_radiance"), false);
  assert.equal(labels.equipmentPriority("recipe_radiance"), 0);
  assert.equal(labels.purchaseNote("recipe_radiance"), "配方");
  assert.equal(catalog.item("item_recipe_radiance"), "图纸（辉耀）");
  assert.equal(catalog.asset("item", "recipe_radiance"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_radiance"), "recipe radiance");
  assert.equal(legacy.asset("item", "item_recipe_radiance"), "assets/item-recipe_radiance.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
