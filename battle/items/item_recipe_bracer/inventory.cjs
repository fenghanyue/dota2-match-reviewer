// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_bracer"));
  assert.equal(labels.itemChoice("item_recipe_bracer"), false);
  assert.equal(labels.equipmentPriority("recipe_bracer"), 0);
  assert.equal(labels.purchaseNote("recipe_bracer"), "配方");
  assert.equal(catalog.item("item_recipe_bracer"), "图纸（护腕）");
  assert.equal(catalog.asset("item", "recipe_bracer"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_bracer"), "recipe bracer");
  assert.equal(legacy.asset("item", "item_recipe_bracer"), "assets/item-recipe_bracer.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
