// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_holy_locket"));
  assert.equal(labels.itemChoice("item_recipe_holy_locket"), false);
  assert.equal(labels.equipmentPriority("recipe_holy_locket"), 0);
  assert.equal(labels.purchaseNote("recipe_holy_locket"), "配方");
  assert.equal(catalog.item("item_recipe_holy_locket"), "图纸（圣洁吊坠）");
  assert.equal(catalog.asset("item", "recipe_holy_locket"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_holy_locket"), "recipe holy locket");
  assert.equal(legacy.asset("item", "item_recipe_holy_locket"), "assets/item-recipe_holy_locket.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
