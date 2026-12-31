// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_blade_mail"));
  assert.equal(labels.itemChoice("item_recipe_blade_mail"), false);
  assert.equal(labels.equipmentPriority("recipe_blade_mail"), 0);
  assert.equal(labels.purchaseNote("recipe_blade_mail"), "配方");
  assert.equal(catalog.item("item_recipe_blade_mail"), "图纸（刃甲）");
  assert.equal(catalog.asset("item", "recipe_blade_mail"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_blade_mail"), "recipe blade mail");
  assert.equal(legacy.asset("item", "item_recipe_blade_mail"), "assets/item-recipe_blade_mail.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
