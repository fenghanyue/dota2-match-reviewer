// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_assault"));
  assert.equal(labels.itemChoice("item_recipe_assault"), false);
  assert.equal(labels.equipmentPriority("recipe_assault"), 0);
  assert.equal(labels.purchaseNote("recipe_assault"), "配方");
  assert.equal(catalog.item("item_recipe_assault"), "图纸（强袭胸甲）");
  assert.equal(catalog.asset("item", "recipe_assault"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_assault"), "recipe assault");
  assert.equal(legacy.asset("item", "item_recipe_assault"), "assets/item-recipe_assault.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
