// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_fallen_sky"));
  assert.equal(labels.itemChoice("item_recipe_fallen_sky"), false);
  assert.equal(labels.equipmentPriority("recipe_fallen_sky"), 0);
  assert.equal(labels.purchaseNote("recipe_fallen_sky"), "配方");
  assert.equal(catalog.item("item_recipe_fallen_sky"), "图纸（天崩）");
  assert.equal(catalog.asset("item", "recipe_fallen_sky"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_fallen_sky"), "recipe fallen sky");
  assert.equal(legacy.asset("item", "item_recipe_fallen_sky"), "assets/item-recipe_fallen_sky.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
