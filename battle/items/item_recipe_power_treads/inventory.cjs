// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_power_treads"));
  assert.equal(labels.itemChoice("item_recipe_power_treads"), false);
  assert.equal(labels.equipmentPriority("recipe_power_treads"), 0);
  assert.equal(labels.purchaseNote("recipe_power_treads"), "配方");
  assert.equal(catalog.item("item_recipe_power_treads"), "图纸（动力鞋）");
  assert.equal(catalog.asset("item", "recipe_power_treads"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_power_treads"), "recipe power treads");
  assert.equal(legacy.asset("item", "item_recipe_power_treads"), "assets/item-recipe_power_treads.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
