// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_bloodthorn"));
  assert.equal(labels.itemChoice("item_recipe_bloodthorn"), false);
  assert.equal(labels.equipmentPriority("recipe_bloodthorn"), 0);
  assert.equal(labels.purchaseNote("recipe_bloodthorn"), "配方");
  assert.equal(catalog.item("item_recipe_bloodthorn"), "图纸（血棘）");
  assert.equal(catalog.asset("item", "recipe_bloodthorn"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_bloodthorn"), "recipe bloodthorn");
  assert.equal(legacy.asset("item", "item_recipe_bloodthorn"), "assets/item-recipe_bloodthorn.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
