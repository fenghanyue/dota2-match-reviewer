// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_diffusal_blade"));
  assert.equal(labels.itemChoice("item_recipe_diffusal_blade"), false);
  assert.equal(labels.equipmentPriority("recipe_diffusal_blade"), 0);
  assert.equal(labels.purchaseNote("recipe_diffusal_blade"), "配方");
  assert.equal(catalog.item("item_recipe_diffusal_blade"), "图纸（净魂之刃）");
  assert.equal(catalog.asset("item", "recipe_diffusal_blade"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_diffusal_blade"), "recipe diffusal blade");
  assert.equal(legacy.asset("item", "item_recipe_diffusal_blade"), "assets/item-recipe_diffusal_blade.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
