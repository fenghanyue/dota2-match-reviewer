// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_phylactery"));
  assert.equal(labels.itemChoice("item_recipe_phylactery"), false);
  assert.equal(labels.equipmentPriority("recipe_phylactery"), 0);
  assert.equal(labels.purchaseNote("recipe_phylactery"), "配方");
  assert.equal(catalog.item("item_recipe_phylactery"), "图纸（灵匣）");
  assert.equal(catalog.asset("item", "recipe_phylactery"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_phylactery"), "recipe phylactery");
  assert.equal(legacy.asset("item", "item_recipe_phylactery"), "assets/item-recipe_phylactery.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
