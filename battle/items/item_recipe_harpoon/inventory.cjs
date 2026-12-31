// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_harpoon"));
  assert.equal(labels.itemChoice("item_recipe_harpoon"), false);
  assert.equal(labels.equipmentPriority("recipe_harpoon"), 0);
  assert.equal(labels.purchaseNote("recipe_harpoon"), "配方");
  assert.equal(catalog.item("item_recipe_harpoon"), "图纸（鱼叉）");
  assert.equal(catalog.asset("item", "recipe_harpoon"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_harpoon"), "recipe harpoon");
  assert.equal(legacy.asset("item", "item_recipe_harpoon"), "assets/item-recipe_harpoon.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
