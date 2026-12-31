// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_urn_of_shadows"));
  assert.equal(labels.itemChoice("item_recipe_urn_of_shadows"), false);
  assert.equal(labels.equipmentPriority("recipe_urn_of_shadows"), 0);
  assert.equal(labels.purchaseNote("recipe_urn_of_shadows"), "配方");
  assert.equal(catalog.item("item_recipe_urn_of_shadows"), "图纸（影之灵龛）");
  assert.equal(catalog.asset("item", "recipe_urn_of_shadows"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_urn_of_shadows"), "recipe urn of shadows");
  assert.equal(legacy.asset("item", "item_recipe_urn_of_shadows"), "assets/item-recipe_urn_of_shadows.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
