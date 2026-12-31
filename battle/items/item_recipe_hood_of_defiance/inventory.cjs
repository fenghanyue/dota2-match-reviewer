// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_hood_of_defiance"));
  assert.equal(labels.itemChoice("item_recipe_hood_of_defiance"), false);
  assert.equal(labels.equipmentPriority("recipe_hood_of_defiance"), 0);
  assert.equal(labels.purchaseNote("recipe_hood_of_defiance"), "配方");
  assert.equal(catalog.item("item_recipe_hood_of_defiance"), "recipe hood of defiance");
  assert.equal(catalog.asset("item", "recipe_hood_of_defiance"), null);
  assert.equal(legacy.item("recipe_hood_of_defiance"), "recipe hood of defiance");
  assert.equal(legacy.asset("item", "item_recipe_hood_of_defiance"), "assets/item-recipe_hood_of_defiance.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
