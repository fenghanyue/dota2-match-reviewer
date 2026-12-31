// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_essence_distiller"));
  assert.equal(labels.itemChoice("item_recipe_essence_distiller"), false);
  assert.equal(labels.equipmentPriority("recipe_essence_distiller"), 0);
  assert.equal(labels.purchaseNote("recipe_essence_distiller"), "配方");
  assert.equal(catalog.item("item_recipe_essence_distiller"), "图纸（精之灵器）");
  assert.equal(catalog.asset("item", "recipe_essence_distiller"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_essence_distiller"), "recipe essence distiller");
  assert.equal(legacy.asset("item", "item_recipe_essence_distiller"), "assets/item-recipe_essence_distiller.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
