// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_starforge"));
  assert.equal(labels.itemChoice("item_recipe_starforge"), false);
  assert.equal(labels.equipmentPriority("recipe_starforge"), 0);
  assert.equal(labels.purchaseNote("recipe_starforge"), "配方");
  assert.equal(catalog.item("item_recipe_starforge"), "图纸（锻星炉）");
  assert.equal(catalog.asset("item", "recipe_starforge"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_starforge"), "recipe starforge");
  assert.equal(legacy.asset("item", "item_recipe_starforge"), "assets/item-recipe_starforge.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
