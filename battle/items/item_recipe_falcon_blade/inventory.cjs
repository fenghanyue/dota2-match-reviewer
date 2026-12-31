// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_falcon_blade"));
  assert.equal(labels.itemChoice("item_recipe_falcon_blade"), false);
  assert.equal(labels.equipmentPriority("recipe_falcon_blade"), 0);
  assert.equal(labels.purchaseNote("recipe_falcon_blade"), "配方");
  assert.equal(catalog.item("item_recipe_falcon_blade"), "图纸（猎鹰战刃）");
  assert.equal(catalog.asset("item", "recipe_falcon_blade"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_falcon_blade"), "recipe falcon blade");
  assert.equal(legacy.asset("item", "item_recipe_falcon_blade"), "assets/item-recipe_falcon_blade.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
