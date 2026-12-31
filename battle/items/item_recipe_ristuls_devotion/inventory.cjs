// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_ristuls_devotion"));
  assert.equal(labels.itemChoice("item_recipe_ristuls_devotion"), false);
  assert.equal(labels.equipmentPriority("recipe_ristuls_devotion"), 0);
  assert.equal(labels.purchaseNote("recipe_ristuls_devotion"), "配方");
  assert.equal(catalog.item("item_recipe_ristuls_devotion"), "图纸（瑞斯图尔的奉献）");
  assert.equal(catalog.asset("item", "recipe_ristuls_devotion"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_ristuls_devotion"), "recipe ristuls devotion");
  assert.equal(legacy.asset("item", "item_recipe_ristuls_devotion"), "assets/item-recipe_ristuls_devotion.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
