// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_invis_sword"));
  assert.equal(labels.itemChoice("item_recipe_invis_sword"), false);
  assert.equal(labels.equipmentPriority("recipe_invis_sword"), 0);
  assert.equal(labels.purchaseNote("recipe_invis_sword"), "配方");
  assert.equal(catalog.item("item_recipe_invis_sword"), "图纸（影刃）");
  assert.equal(catalog.asset("item", "recipe_invis_sword"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_invis_sword"), "recipe invis sword");
  assert.equal(legacy.asset("item", "item_recipe_invis_sword"), "assets/item-recipe_invis_sword.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
