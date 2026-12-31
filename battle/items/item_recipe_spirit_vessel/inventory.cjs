// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_spirit_vessel"));
  assert.equal(labels.itemChoice("item_recipe_spirit_vessel"), false);
  assert.equal(labels.equipmentPriority("recipe_spirit_vessel"), 0);
  assert.equal(labels.purchaseNote("recipe_spirit_vessel"), "配方");
  assert.equal(catalog.item("item_recipe_spirit_vessel"), "图纸（魂之灵瓮）");
  assert.equal(catalog.asset("item", "recipe_spirit_vessel"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_spirit_vessel"), "recipe spirit vessel");
  assert.equal(legacy.asset("item", "item_recipe_spirit_vessel"), "assets/item-recipe_spirit_vessel.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
