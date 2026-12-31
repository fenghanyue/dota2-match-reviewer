// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_oblivion_staff"));
  assert.equal(labels.itemChoice("item_recipe_oblivion_staff"), false);
  assert.equal(labels.equipmentPriority("recipe_oblivion_staff"), 0);
  assert.equal(labels.purchaseNote("recipe_oblivion_staff"), "配方");
  assert.equal(catalog.item("item_recipe_oblivion_staff"), "图纸（空明杖）");
  assert.equal(catalog.asset("item", "recipe_oblivion_staff"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_oblivion_staff"), "recipe oblivion staff");
  assert.equal(legacy.asset("item", "item_recipe_oblivion_staff"), "assets/item-recipe_oblivion_staff.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
