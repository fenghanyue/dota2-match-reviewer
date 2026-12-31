// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_heart"));
  assert.equal(labels.itemChoice("item_recipe_heart"), false);
  assert.equal(labels.equipmentPriority("recipe_heart"), 0);
  assert.equal(labels.purchaseNote("recipe_heart"), "配方");
  assert.equal(catalog.item("item_recipe_heart"), "图纸（恐鳌之心）");
  assert.equal(catalog.asset("item", "recipe_heart"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_heart"), "recipe heart");
  assert.equal(legacy.asset("item", "item_recipe_heart"), "assets/item-recipe_heart.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
