// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_bloodslinger"));
  assert.equal(labels.itemChoice("item_recipe_bloodslinger"), false);
  assert.equal(labels.equipmentPriority("recipe_bloodslinger"), 0);
  assert.equal(labels.purchaseNote("recipe_bloodslinger"), "配方");
  assert.equal(catalog.item("item_recipe_bloodslinger"), "图纸（血腥投带）");
  assert.equal(catalog.asset("item", "recipe_bloodslinger"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_bloodslinger"), "recipe bloodslinger");
  assert.equal(legacy.asset("item", "item_recipe_bloodslinger"), "assets/item-recipe_bloodslinger.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
