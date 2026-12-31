// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_kaya_and_sange"));
  assert.equal(labels.itemChoice("item_recipe_kaya_and_sange"), false);
  assert.equal(labels.equipmentPriority("recipe_kaya_and_sange"), 0);
  assert.equal(labels.purchaseNote("recipe_kaya_and_sange"), "配方");
  assert.equal(catalog.item("item_recipe_kaya_and_sange"), "图纸（散慧对剑）");
  assert.equal(catalog.asset("item", "recipe_kaya_and_sange"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_kaya_and_sange"), "recipe kaya and sange");
  assert.equal(legacy.asset("item", "item_recipe_kaya_and_sange"), "assets/item-recipe_kaya_and_sange.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
