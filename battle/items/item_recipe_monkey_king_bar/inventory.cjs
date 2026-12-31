// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_monkey_king_bar"));
  assert.equal(labels.itemChoice("item_recipe_monkey_king_bar"), false);
  assert.equal(labels.equipmentPriority("recipe_monkey_king_bar"), 0);
  assert.equal(labels.purchaseNote("recipe_monkey_king_bar"), "配方");
  assert.equal(catalog.item("item_recipe_monkey_king_bar"), "图纸（金箍棒）");
  assert.equal(catalog.asset("item", "recipe_monkey_king_bar"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_monkey_king_bar"), "recipe monkey king bar");
  assert.equal(legacy.asset("item", "item_recipe_monkey_king_bar"), "assets/item-recipe_monkey_king_bar.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
