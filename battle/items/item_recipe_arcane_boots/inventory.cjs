// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_arcane_boots"));
  assert.equal(labels.itemChoice("item_recipe_arcane_boots"), false);
  assert.equal(labels.equipmentPriority("recipe_arcane_boots"), 0);
  assert.equal(labels.purchaseNote("recipe_arcane_boots"), "配方");
  assert.equal(catalog.item("item_recipe_arcane_boots"), "图纸（奥术鞋）");
  assert.equal(catalog.asset("item", "recipe_arcane_boots"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_arcane_boots"), "recipe arcane boots");
  assert.equal(legacy.asset("item", "item_recipe_arcane_boots"), "assets/item-recipe_arcane_boots.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
