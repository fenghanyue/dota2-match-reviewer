// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_octarine_core"));
  assert.equal(labels.itemChoice("item_recipe_octarine_core"), false);
  assert.equal(labels.equipmentPriority("recipe_octarine_core"), 0);
  assert.equal(labels.purchaseNote("recipe_octarine_core"), "配方");
  assert.equal(catalog.item("item_recipe_octarine_core"), "图纸（玲珑心）");
  assert.equal(catalog.asset("item", "recipe_octarine_core"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_octarine_core"), "recipe octarine core");
  assert.equal(legacy.asset("item", "item_recipe_octarine_core"), "assets/item-recipe_octarine_core.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
