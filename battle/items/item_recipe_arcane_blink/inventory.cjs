// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_arcane_blink"));
  assert.equal(labels.itemChoice("item_recipe_arcane_blink"), false);
  assert.equal(labels.equipmentPriority("recipe_arcane_blink"), 0);
  assert.equal(labels.purchaseNote("recipe_arcane_blink"), "配方");
  assert.equal(catalog.item("item_recipe_arcane_blink"), "图纸（秘奥闪光）");
  assert.equal(catalog.asset("item", "recipe_arcane_blink"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_arcane_blink"), "recipe arcane blink");
  assert.equal(legacy.asset("item", "item_recipe_arcane_blink"), "assets/item-recipe_arcane_blink.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
