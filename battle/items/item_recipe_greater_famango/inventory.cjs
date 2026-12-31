// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_greater_famango"));
  assert.equal(labels.itemChoice("item_recipe_greater_famango"), false);
  assert.equal(labels.equipmentPriority("recipe_greater_famango"), 0);
  assert.equal(labels.purchaseNote("recipe_greater_famango"), "配方");
  assert.equal(catalog.item("item_recipe_greater_famango"), "图纸（巨大疗伤莲花）");
  assert.equal(catalog.asset("item", "recipe_greater_famango"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_greater_famango"), "recipe greater famango");
  assert.equal(legacy.asset("item", "item_recipe_greater_famango"), "assets/item-recipe_greater_famango.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
