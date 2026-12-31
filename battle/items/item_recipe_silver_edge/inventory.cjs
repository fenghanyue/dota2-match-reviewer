// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_silver_edge"));
  assert.equal(labels.itemChoice("item_recipe_silver_edge"), false);
  assert.equal(labels.equipmentPriority("recipe_silver_edge"), 0);
  assert.equal(labels.purchaseNote("recipe_silver_edge"), "配方");
  assert.equal(catalog.item("item_recipe_silver_edge"), "图纸（白银之锋）");
  assert.equal(catalog.asset("item", "recipe_silver_edge"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_silver_edge"), "recipe silver edge");
  assert.equal(legacy.asset("item", "item_recipe_silver_edge"), "assets/item-recipe_silver_edge.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
