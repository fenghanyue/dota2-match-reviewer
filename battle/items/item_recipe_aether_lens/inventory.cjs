// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_aether_lens"));
  assert.equal(labels.itemChoice("item_recipe_aether_lens"), false);
  assert.equal(labels.equipmentPriority("recipe_aether_lens"), 0);
  assert.equal(labels.purchaseNote("recipe_aether_lens"), "配方");
  assert.equal(catalog.item("item_recipe_aether_lens"), "图纸（以太透镜）");
  assert.equal(catalog.asset("item", "recipe_aether_lens"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_aether_lens"), "recipe aether lens");
  assert.equal(legacy.asset("item", "item_recipe_aether_lens"), "assets/item-recipe_aether_lens.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
