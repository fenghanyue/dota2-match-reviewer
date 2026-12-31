// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_magic_wand"));
  assert.equal(labels.itemChoice("item_recipe_magic_wand"), false);
  assert.equal(labels.equipmentPriority("recipe_magic_wand"), 0);
  assert.equal(labels.purchaseNote("recipe_magic_wand"), "配方");
  assert.equal(catalog.item("item_recipe_magic_wand"), "图纸（魔杖）");
  assert.equal(catalog.asset("item", "recipe_magic_wand"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_magic_wand"), "recipe magic wand");
  assert.equal(legacy.asset("item", "item_recipe_magic_wand"), "assets/item-recipe_magic_wand.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
