// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_force_staff"));
  assert.equal(labels.itemChoice("item_recipe_force_staff"), false);
  assert.equal(labels.equipmentPriority("recipe_force_staff"), 0);
  assert.equal(labels.purchaseNote("recipe_force_staff"), "配方");
  assert.equal(catalog.item("item_recipe_force_staff"), "图纸（原力法杖）");
  assert.equal(catalog.asset("item", "recipe_force_staff"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_force_staff"), "recipe force staff");
  assert.equal(legacy.asset("item", "item_recipe_force_staff"), "assets/item-recipe_force_staff.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
