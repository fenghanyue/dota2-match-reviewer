// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_vladmir"));
  assert.equal(labels.itemChoice("item_recipe_vladmir"), false);
  assert.equal(labels.equipmentPriority("recipe_vladmir"), 0);
  assert.equal(labels.purchaseNote("recipe_vladmir"), "配方");
  assert.equal(catalog.item("item_recipe_vladmir"), "图纸（弗拉迪米尔的祭品）");
  assert.equal(catalog.asset("item", "recipe_vladmir"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_vladmir"), "recipe vladmir");
  assert.equal(legacy.asset("item", "item_recipe_vladmir"), "assets/item-recipe_vladmir.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
