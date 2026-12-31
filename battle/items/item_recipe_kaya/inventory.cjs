// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_kaya"));
  assert.equal(labels.itemChoice("item_recipe_kaya"), false);
  assert.equal(labels.equipmentPriority("recipe_kaya"), 0);
  assert.equal(labels.purchaseNote("recipe_kaya"), "配方");
  assert.equal(catalog.item("item_recipe_kaya"), "图纸（慧光）");
  assert.equal(catalog.asset("item", "recipe_kaya"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_kaya"), "recipe kaya");
  assert.equal(legacy.asset("item", "item_recipe_kaya"), "assets/item-recipe_kaya.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
