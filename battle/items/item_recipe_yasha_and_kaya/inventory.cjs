// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_yasha_and_kaya"));
  assert.equal(labels.itemChoice("item_recipe_yasha_and_kaya"), false);
  assert.equal(labels.equipmentPriority("recipe_yasha_and_kaya"), 0);
  assert.equal(labels.purchaseNote("recipe_yasha_and_kaya"), "配方");
  assert.equal(catalog.item("item_recipe_yasha_and_kaya"), "图纸（慧夜对剑）");
  assert.equal(catalog.asset("item", "recipe_yasha_and_kaya"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_yasha_and_kaya"), "recipe yasha and kaya");
  assert.equal(legacy.asset("item", "item_recipe_yasha_and_kaya"), "assets/item-recipe_yasha_and_kaya.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
