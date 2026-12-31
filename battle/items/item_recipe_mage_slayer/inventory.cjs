// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_mage_slayer"));
  assert.equal(labels.itemChoice("item_recipe_mage_slayer"), false);
  assert.equal(labels.equipmentPriority("recipe_mage_slayer"), 0);
  assert.equal(labels.purchaseNote("recipe_mage_slayer"), "配方");
  assert.equal(catalog.item("item_recipe_mage_slayer"), "图纸（巫师之刃）");
  assert.equal(catalog.asset("item", "recipe_mage_slayer"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_mage_slayer"), "recipe mage slayer");
  assert.equal(legacy.asset("item", "item_recipe_mage_slayer"), "assets/item-recipe_mage_slayer.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
