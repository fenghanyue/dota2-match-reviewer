// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_hurricane_pike"));
  assert.equal(labels.itemChoice("item_recipe_hurricane_pike"), false);
  assert.equal(labels.equipmentPriority("recipe_hurricane_pike"), 0);
  assert.equal(labels.purchaseNote("recipe_hurricane_pike"), "配方");
  assert.equal(catalog.item("item_recipe_hurricane_pike"), "图纸（飓风长戟）");
  assert.equal(catalog.asset("item", "recipe_hurricane_pike"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_hurricane_pike"), "recipe hurricane pike");
  assert.equal(legacy.asset("item", "item_recipe_hurricane_pike"), "assets/item-recipe_hurricane_pike.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
