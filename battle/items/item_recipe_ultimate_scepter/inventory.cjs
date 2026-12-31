// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_ultimate_scepter"));
  assert.equal(labels.itemChoice("item_recipe_ultimate_scepter"), false);
  assert.equal(labels.equipmentPriority("recipe_ultimate_scepter"), 0);
  assert.equal(labels.purchaseNote("recipe_ultimate_scepter"), "配方");
  assert.equal(catalog.item("item_recipe_ultimate_scepter"), "图纸（阿哈利姆神杖）");
  assert.equal(catalog.asset("item", "recipe_ultimate_scepter"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_ultimate_scepter"), "recipe ultimate scepter");
  assert.equal(legacy.asset("item", "item_recipe_ultimate_scepter"), "assets/item-recipe_ultimate_scepter.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
