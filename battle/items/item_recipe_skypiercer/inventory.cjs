// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_skypiercer"));
  assert.equal(labels.itemChoice("item_recipe_skypiercer"), false);
  assert.equal(labels.equipmentPriority("recipe_skypiercer"), 0);
  assert.equal(labels.purchaseNote("recipe_skypiercer"), "配方");
  assert.equal(catalog.item("item_recipe_skypiercer"), "图纸（破天之矛）");
  assert.equal(catalog.asset("item", "recipe_skypiercer"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_skypiercer"), "recipe skypiercer");
  assert.equal(legacy.asset("item", "item_recipe_skypiercer"), "assets/item-recipe_skypiercer.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
