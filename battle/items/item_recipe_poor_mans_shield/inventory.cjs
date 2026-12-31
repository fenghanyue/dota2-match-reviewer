// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_poor_mans_shield"));
  assert.equal(labels.itemChoice("item_recipe_poor_mans_shield"), false);
  assert.equal(labels.equipmentPriority("recipe_poor_mans_shield"), 0);
  assert.equal(labels.purchaseNote("recipe_poor_mans_shield"), "配方");
  assert.equal(catalog.item("item_recipe_poor_mans_shield"), "recipe poor mans shield");
  assert.equal(catalog.asset("item", "recipe_poor_mans_shield"), null);
  assert.equal(legacy.item("recipe_poor_mans_shield"), "recipe poor mans shield");
  assert.equal(legacy.asset("item", "item_recipe_poor_mans_shield"), "assets/item-recipe_poor_mans_shield.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
