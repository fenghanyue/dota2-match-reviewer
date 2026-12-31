// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_tranquil_boots"));
  assert.equal(labels.itemChoice("item_recipe_tranquil_boots"), false);
  assert.equal(labels.equipmentPriority("recipe_tranquil_boots"), 0);
  assert.equal(labels.purchaseNote("recipe_tranquil_boots"), "配方");
  assert.equal(catalog.item("item_recipe_tranquil_boots"), "图纸（静谧之鞋）");
  assert.equal(catalog.asset("item", "recipe_tranquil_boots"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_tranquil_boots"), "recipe tranquil boots");
  assert.equal(legacy.asset("item", "item_recipe_tranquil_boots"), "assets/item-recipe_tranquil_boots.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
