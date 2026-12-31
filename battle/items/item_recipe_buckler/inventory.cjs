// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_buckler"));
  assert.equal(labels.itemChoice("item_recipe_buckler"), false);
  assert.equal(labels.equipmentPriority("recipe_buckler"), 0);
  assert.equal(labels.purchaseNote("recipe_buckler"), "配方");
  assert.equal(catalog.item("item_recipe_buckler"), "图纸（玄冥盾牌）");
  assert.equal(catalog.asset("item", "recipe_buckler"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_buckler"), "recipe buckler");
  assert.equal(legacy.asset("item", "item_recipe_buckler"), "assets/item-recipe_buckler.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
