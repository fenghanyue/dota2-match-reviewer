// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_heavens_halberd"));
  assert.equal(labels.itemChoice("item_recipe_heavens_halberd"), false);
  assert.equal(labels.equipmentPriority("recipe_heavens_halberd"), 0);
  assert.equal(labels.purchaseNote("recipe_heavens_halberd"), "配方");
  assert.equal(catalog.item("item_recipe_heavens_halberd"), "图纸（天堂之戟）");
  assert.equal(catalog.asset("item", "recipe_heavens_halberd"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_heavens_halberd"), "recipe heavens halberd");
  assert.equal(legacy.asset("item", "item_recipe_heavens_halberd"), "assets/item-recipe_heavens_halberd.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
