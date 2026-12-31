// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_rapier"));
  assert.equal(labels.itemChoice("item_recipe_rapier"), false);
  assert.equal(labels.equipmentPriority("recipe_rapier"), 0);
  assert.equal(labels.purchaseNote("recipe_rapier"), "配方");
  assert.equal(catalog.item("item_recipe_rapier"), "图纸（圣剑）");
  assert.equal(catalog.asset("item", "recipe_rapier"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_rapier"), "recipe rapier");
  assert.equal(legacy.asset("item", "item_recipe_rapier"), "assets/item-recipe_rapier.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
