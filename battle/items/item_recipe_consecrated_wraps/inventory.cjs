// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_consecrated_wraps"));
  assert.equal(labels.itemChoice("item_recipe_consecrated_wraps"), false);
  assert.equal(labels.equipmentPriority("recipe_consecrated_wraps"), 0);
  assert.equal(labels.purchaseNote("recipe_consecrated_wraps"), "配方");
  assert.equal(catalog.item("item_recipe_consecrated_wraps"), "图纸（圣化护服）");
  assert.equal(catalog.asset("item", "recipe_consecrated_wraps"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_consecrated_wraps"), "recipe consecrated wraps");
  assert.equal(legacy.asset("item", "item_recipe_consecrated_wraps"), "assets/item-recipe_consecrated_wraps.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
