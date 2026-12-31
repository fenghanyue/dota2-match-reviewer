// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_orb_of_corrosion"));
  assert.equal(labels.itemChoice("item_recipe_orb_of_corrosion"), false);
  assert.equal(labels.equipmentPriority("recipe_orb_of_corrosion"), 0);
  assert.equal(labels.purchaseNote("recipe_orb_of_corrosion"), "配方");
  assert.equal(catalog.item("item_recipe_orb_of_corrosion"), "图纸（腐蚀之珠）");
  assert.equal(catalog.asset("item", "recipe_orb_of_corrosion"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_orb_of_corrosion"), "recipe orb of corrosion");
  assert.equal(legacy.asset("item", "item_recipe_orb_of_corrosion"), "assets/item-recipe_orb_of_corrosion.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
