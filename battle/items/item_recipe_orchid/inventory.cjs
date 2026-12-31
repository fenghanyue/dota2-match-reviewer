// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_orchid"));
  assert.equal(labels.itemChoice("item_recipe_orchid"), false);
  assert.equal(labels.equipmentPriority("recipe_orchid"), 0);
  assert.equal(labels.purchaseNote("recipe_orchid"), "配方");
  assert.equal(catalog.item("item_recipe_orchid"), "图纸（紫怨）");
  assert.equal(catalog.asset("item", "recipe_orchid"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_orchid"), "recipe orchid");
  assert.equal(legacy.asset("item", "item_recipe_orchid"), "assets/item-recipe_orchid.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
