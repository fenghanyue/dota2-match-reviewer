// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_mekansm"));
  assert.equal(labels.itemChoice("item_recipe_mekansm"), false);
  assert.equal(labels.equipmentPriority("recipe_mekansm"), 0);
  assert.equal(labels.purchaseNote("recipe_mekansm"), "配方");
  assert.equal(catalog.item("item_recipe_mekansm"), "图纸（梅肯斯姆）");
  assert.equal(catalog.asset("item", "recipe_mekansm"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_mekansm"), "recipe mekansm");
  assert.equal(legacy.asset("item", "item_recipe_mekansm"), "assets/item-recipe_mekansm.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
