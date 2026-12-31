// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_greater_crit"));
  assert.equal(labels.itemChoice("item_recipe_greater_crit"), false);
  assert.equal(labels.equipmentPriority("recipe_greater_crit"), 0);
  assert.equal(labels.purchaseNote("recipe_greater_crit"), "配方");
  assert.equal(catalog.item("item_recipe_greater_crit"), "图纸（代达罗斯之殇）");
  assert.equal(catalog.asset("item", "recipe_greater_crit"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_greater_crit"), "recipe greater crit");
  assert.equal(legacy.asset("item", "item_recipe_greater_crit"), "assets/item-recipe_greater_crit.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
