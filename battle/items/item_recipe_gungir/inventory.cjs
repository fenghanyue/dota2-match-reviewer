// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_gungir"));
  assert.equal(labels.itemChoice("item_recipe_gungir"), false);
  assert.equal(labels.equipmentPriority("recipe_gungir"), 0);
  assert.equal(labels.purchaseNote("recipe_gungir"), "配方");
  assert.equal(catalog.item("item_recipe_gungir"), "图纸（缚灵索）");
  assert.equal(catalog.asset("item", "recipe_gungir"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_gungir"), "recipe gungir");
  assert.equal(legacy.asset("item", "item_recipe_gungir"), "assets/item-recipe_gungir.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
