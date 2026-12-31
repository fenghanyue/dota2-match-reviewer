// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_skadi"));
  assert.equal(labels.itemChoice("item_recipe_skadi"), false);
  assert.equal(labels.equipmentPriority("recipe_skadi"), 0);
  assert.equal(labels.purchaseNote("recipe_skadi"), "配方");
  assert.equal(catalog.item("item_recipe_skadi"), "图纸（斯嘉蒂之眼）");
  assert.equal(catalog.asset("item", "recipe_skadi"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_skadi"), "recipe skadi");
  assert.equal(legacy.asset("item", "item_recipe_skadi"), "assets/item-recipe_skadi.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
