// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_pers"));
  assert.equal(labels.itemChoice("item_recipe_pers"), false);
  assert.equal(labels.equipmentPriority("recipe_pers"), 0);
  assert.equal(labels.purchaseNote("recipe_pers"), "配方");
  assert.equal(catalog.item("item_recipe_pers"), "图纸（坚韧球）");
  assert.equal(catalog.asset("item", "recipe_pers"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_pers"), "recipe pers");
  assert.equal(legacy.asset("item", "item_recipe_pers"), "assets/item-recipe_pers.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
