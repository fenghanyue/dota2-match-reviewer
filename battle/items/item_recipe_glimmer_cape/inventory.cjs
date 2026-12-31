// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_glimmer_cape"));
  assert.equal(labels.itemChoice("item_recipe_glimmer_cape"), false);
  assert.equal(labels.equipmentPriority("recipe_glimmer_cape"), 0);
  assert.equal(labels.purchaseNote("recipe_glimmer_cape"), "配方");
  assert.equal(catalog.item("item_recipe_glimmer_cape"), "图纸（微光披风）");
  assert.equal(catalog.asset("item", "recipe_glimmer_cape"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_glimmer_cape"), "recipe glimmer cape");
  assert.equal(legacy.asset("item", "item_recipe_glimmer_cape"), "assets/item-recipe_glimmer_cape.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
