// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_lotus_orb"));
  assert.equal(labels.itemChoice("item_recipe_lotus_orb"), false);
  assert.equal(labels.equipmentPriority("recipe_lotus_orb"), 0);
  assert.equal(labels.purchaseNote("recipe_lotus_orb"), "配方");
  assert.equal(catalog.item("item_recipe_lotus_orb"), "图纸（清莲宝珠）");
  assert.equal(catalog.asset("item", "recipe_lotus_orb"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_lotus_orb"), "recipe lotus orb");
  assert.equal(legacy.asset("item", "item_recipe_lotus_orb"), "assets/item-recipe_lotus_orb.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
