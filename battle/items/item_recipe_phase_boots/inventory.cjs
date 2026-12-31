// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_phase_boots"));
  assert.equal(labels.itemChoice("item_recipe_phase_boots"), false);
  assert.equal(labels.equipmentPriority("recipe_phase_boots"), 0);
  assert.equal(labels.purchaseNote("recipe_phase_boots"), "配方");
  assert.equal(catalog.item("item_recipe_phase_boots"), "图纸（相位鞋）");
  assert.equal(catalog.asset("item", "recipe_phase_boots"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_phase_boots"), "recipe phase boots");
  assert.equal(legacy.asset("item", "item_recipe_phase_boots"), "assets/item-recipe_phase_boots.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
