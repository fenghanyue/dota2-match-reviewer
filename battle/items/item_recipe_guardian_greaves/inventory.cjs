// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_guardian_greaves"));
  assert.equal(labels.itemChoice("item_recipe_guardian_greaves"), false);
  assert.equal(labels.equipmentPriority("recipe_guardian_greaves"), 0);
  assert.equal(labels.purchaseNote("recipe_guardian_greaves"), "配方");
  assert.equal(catalog.item("item_recipe_guardian_greaves"), "图纸（卫士胫甲）");
  assert.equal(catalog.asset("item", "recipe_guardian_greaves"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_guardian_greaves"), "recipe guardian greaves");
  assert.equal(legacy.asset("item", "item_recipe_guardian_greaves"), "assets/item-recipe_guardian_greaves.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
