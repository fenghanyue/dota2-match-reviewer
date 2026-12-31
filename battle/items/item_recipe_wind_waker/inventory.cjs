// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_wind_waker"));
  assert.equal(labels.itemChoice("item_recipe_wind_waker"), false);
  assert.equal(labels.equipmentPriority("recipe_wind_waker"), 0);
  assert.equal(labels.purchaseNote("recipe_wind_waker"), "配方");
  assert.equal(catalog.item("item_recipe_wind_waker"), "图纸（风之杖）");
  assert.equal(catalog.asset("item", "recipe_wind_waker"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_wind_waker"), "recipe wind waker");
  assert.equal(legacy.asset("item", "item_recipe_wind_waker"), "assets/item-recipe_wind_waker.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
