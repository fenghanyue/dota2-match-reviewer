// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_pavise"));
  assert.equal(labels.itemChoice("item_recipe_pavise"), false);
  assert.equal(labels.equipmentPriority("recipe_pavise"), 0);
  assert.equal(labels.purchaseNote("recipe_pavise"), "配方");
  assert.equal(catalog.item("item_recipe_pavise"), "图纸（长盾）");
  assert.equal(catalog.asset("item", "recipe_pavise"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_pavise"), "recipe pavise");
  assert.equal(legacy.asset("item", "item_recipe_pavise"), "assets/item-recipe_pavise.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
