// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_dragon_lance"));
  assert.equal(labels.itemChoice("item_recipe_dragon_lance"), false);
  assert.equal(labels.equipmentPriority("recipe_dragon_lance"), 0);
  assert.equal(labels.purchaseNote("recipe_dragon_lance"), "配方");
  assert.equal(catalog.item("item_recipe_dragon_lance"), "图纸（魔龙枪）");
  assert.equal(catalog.asset("item", "recipe_dragon_lance"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_dragon_lance"), "recipe dragon lance");
  assert.equal(legacy.asset("item", "item_recipe_dragon_lance"), "assets/item-recipe_dragon_lance.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
