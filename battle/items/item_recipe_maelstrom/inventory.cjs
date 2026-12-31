// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_maelstrom"));
  assert.equal(labels.itemChoice("item_recipe_maelstrom"), false);
  assert.equal(labels.equipmentPriority("recipe_maelstrom"), 0);
  assert.equal(labels.purchaseNote("recipe_maelstrom"), "配方");
  assert.equal(catalog.item("item_recipe_maelstrom"), "图纸（漩涡）");
  assert.equal(catalog.asset("item", "recipe_maelstrom"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_maelstrom"), "recipe maelstrom");
  assert.equal(legacy.asset("item", "item_recipe_maelstrom"), "assets/item-recipe_maelstrom.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
