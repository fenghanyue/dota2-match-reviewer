// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_mjollnir"));
  assert.equal(labels.itemChoice("item_recipe_mjollnir"), false);
  assert.equal(labels.equipmentPriority("recipe_mjollnir"), 0);
  assert.equal(labels.purchaseNote("recipe_mjollnir"), "配方");
  assert.equal(catalog.item("item_recipe_mjollnir"), "图纸（雷神之锤）");
  assert.equal(catalog.asset("item", "recipe_mjollnir"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_mjollnir"), "recipe mjollnir");
  assert.equal(legacy.asset("item", "item_recipe_mjollnir"), "assets/item-recipe_mjollnir.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
