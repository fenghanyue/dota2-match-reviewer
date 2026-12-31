// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_wraith_band"));
  assert.equal(labels.itemChoice("item_recipe_wraith_band"), false);
  assert.equal(labels.equipmentPriority("recipe_wraith_band"), 0);
  assert.equal(labels.purchaseNote("recipe_wraith_band"), "配方");
  assert.equal(catalog.item("item_recipe_wraith_band"), "图纸（怨灵系带）");
  assert.equal(catalog.asset("item", "recipe_wraith_band"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_wraith_band"), "recipe wraith band");
  assert.equal(legacy.asset("item", "item_recipe_wraith_band"), "assets/item-recipe_wraith_band.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
