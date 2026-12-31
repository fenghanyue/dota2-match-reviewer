// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_ward_dispenser"));
  assert.equal(labels.itemChoice("item_recipe_ward_dispenser"), false);
  assert.equal(labels.equipmentPriority("recipe_ward_dispenser"), 0);
  assert.equal(labels.purchaseNote("recipe_ward_dispenser"), "配方");
  assert.equal(catalog.item("item_recipe_ward_dispenser"), "图纸（侦察·岗哨守卫）");
  assert.equal(catalog.asset("item", "recipe_ward_dispenser"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_ward_dispenser"), "recipe ward dispenser");
  assert.equal(legacy.asset("item", "item_recipe_ward_dispenser"), "assets/item-recipe_ward_dispenser.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
