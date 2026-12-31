// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_crimson_guard"));
  assert.equal(labels.itemChoice("item_recipe_crimson_guard"), false);
  assert.equal(labels.equipmentPriority("recipe_crimson_guard"), 0);
  assert.equal(labels.purchaseNote("recipe_crimson_guard"), "配方");
  assert.equal(catalog.item("item_recipe_crimson_guard"), "图纸（赤红甲）");
  assert.equal(catalog.asset("item", "recipe_crimson_guard"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_crimson_guard"), "recipe crimson guard");
  assert.equal(legacy.asset("item", "item_recipe_crimson_guard"), "assets/item-recipe_crimson_guard.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
