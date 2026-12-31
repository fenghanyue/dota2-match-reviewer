// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_wraith_pact"));
  assert.equal(labels.itemChoice("item_recipe_wraith_pact"), false);
  assert.equal(labels.equipmentPriority("recipe_wraith_pact"), 0);
  assert.equal(labels.purchaseNote("recipe_wraith_pact"), "配方");
  assert.equal(catalog.item("item_recipe_wraith_pact"), "图纸（怨灵之契）");
  assert.equal(catalog.asset("item", "recipe_wraith_pact"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_wraith_pact"), "recipe wraith pact");
  assert.equal(legacy.asset("item", "item_recipe_wraith_pact"), "assets/item-recipe_wraith_pact.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
