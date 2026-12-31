// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_disperser"));
  assert.equal(labels.itemChoice("item_recipe_disperser"), false);
  assert.equal(labels.equipmentPriority("recipe_disperser"), 0);
  assert.equal(labels.purchaseNote("recipe_disperser"), "配方");
  assert.equal(catalog.item("item_recipe_disperser"), "图纸（散魂剑）");
  assert.equal(catalog.asset("item", "recipe_disperser"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_disperser"), "recipe disperser");
  assert.equal(legacy.asset("item", "item_recipe_disperser"), "assets/item-recipe_disperser.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
