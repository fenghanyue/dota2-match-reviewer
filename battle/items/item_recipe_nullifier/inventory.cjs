// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_nullifier"));
  assert.equal(labels.itemChoice("item_recipe_nullifier"), false);
  assert.equal(labels.equipmentPriority("recipe_nullifier"), 0);
  assert.equal(labels.purchaseNote("recipe_nullifier"), "配方");
  assert.equal(catalog.item("item_recipe_nullifier"), "图纸（否决坠饰）");
  assert.equal(catalog.asset("item", "recipe_nullifier"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_nullifier"), "recipe nullifier");
  assert.equal(legacy.asset("item", "item_recipe_nullifier"), "assets/item-recipe_nullifier.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
