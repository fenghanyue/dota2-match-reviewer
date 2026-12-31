// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_rod_of_atos"));
  assert.equal(labels.itemChoice("item_recipe_rod_of_atos"), false);
  assert.equal(labels.equipmentPriority("recipe_rod_of_atos"), 0);
  assert.equal(labels.purchaseNote("recipe_rod_of_atos"), "配方");
  assert.equal(catalog.item("item_recipe_rod_of_atos"), "图纸（阿托斯之棍）");
  assert.equal(catalog.asset("item", "recipe_rod_of_atos"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_rod_of_atos"), "recipe rod of atos");
  assert.equal(legacy.asset("item", "item_recipe_rod_of_atos"), "assets/item-recipe_rod_of_atos.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
