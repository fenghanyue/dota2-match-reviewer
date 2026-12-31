// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_meteor_hammer"));
  assert.equal(labels.itemChoice("item_recipe_meteor_hammer"), false);
  assert.equal(labels.equipmentPriority("recipe_meteor_hammer"), 0);
  assert.equal(labels.purchaseNote("recipe_meteor_hammer"), "配方");
  assert.equal(catalog.item("item_recipe_meteor_hammer"), "图纸（陨星锤）");
  assert.equal(catalog.asset("item", "recipe_meteor_hammer"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_meteor_hammer"), "recipe meteor hammer");
  assert.equal(legacy.asset("item", "item_recipe_meteor_hammer"), "assets/item-recipe_meteor_hammer.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
