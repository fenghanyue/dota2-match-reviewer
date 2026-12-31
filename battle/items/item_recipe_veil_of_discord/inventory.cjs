// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_veil_of_discord"));
  assert.equal(labels.itemChoice("item_recipe_veil_of_discord"), false);
  assert.equal(labels.equipmentPriority("recipe_veil_of_discord"), 0);
  assert.equal(labels.purchaseNote("recipe_veil_of_discord"), "配方");
  assert.equal(catalog.item("item_recipe_veil_of_discord"), "图纸（纷争面纱）");
  assert.equal(catalog.asset("item", "recipe_veil_of_discord"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_veil_of_discord"), "recipe veil of discord");
  assert.equal(legacy.asset("item", "item_recipe_veil_of_discord"), "assets/item-recipe_veil_of_discord.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
