// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_necronomicon_2"));
  assert.equal(labels.itemChoice("item_recipe_necronomicon_2"), false);
  assert.equal(labels.equipmentPriority("recipe_necronomicon_2"), 0);
  assert.equal(labels.purchaseNote("recipe_necronomicon_2"), "配方");
  assert.equal(catalog.item("item_recipe_necronomicon_2"), "图纸（死灵书）");
  assert.equal(catalog.asset("item", "recipe_necronomicon_2"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_necronomicon_2"), "recipe necronomicon 2");
  assert.equal(legacy.asset("item", "item_recipe_necronomicon_2"), "assets/item-recipe_necronomicon_2.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
