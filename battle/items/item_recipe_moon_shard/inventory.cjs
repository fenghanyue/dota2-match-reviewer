// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_moon_shard"));
  assert.equal(labels.itemChoice("item_recipe_moon_shard"), false);
  assert.equal(labels.equipmentPriority("recipe_moon_shard"), 0);
  assert.equal(labels.purchaseNote("recipe_moon_shard"), "配方");
  assert.equal(catalog.item("item_recipe_moon_shard"), "图纸（银月之晶）");
  assert.equal(catalog.asset("item", "recipe_moon_shard"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_moon_shard"), "recipe moon shard");
  assert.equal(legacy.asset("item", "item_recipe_moon_shard"), "assets/item-recipe_moon_shard.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
