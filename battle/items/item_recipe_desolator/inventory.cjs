// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_desolator"));
  assert.equal(labels.itemChoice("item_recipe_desolator"), false);
  assert.equal(labels.equipmentPriority("recipe_desolator"), 0);
  assert.equal(labels.purchaseNote("recipe_desolator"), "配方");
  assert.equal(catalog.item("item_recipe_desolator"), "图纸（黯灭）");
  assert.equal(catalog.asset("item", "recipe_desolator"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_desolator"), "recipe desolator");
  assert.equal(legacy.asset("item", "item_recipe_desolator"), "assets/item-recipe_desolator.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
