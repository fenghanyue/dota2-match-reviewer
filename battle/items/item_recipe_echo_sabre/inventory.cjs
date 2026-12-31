// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_echo_sabre"));
  assert.equal(labels.itemChoice("item_recipe_echo_sabre"), false);
  assert.equal(labels.equipmentPriority("recipe_echo_sabre"), 0);
  assert.equal(labels.purchaseNote("recipe_echo_sabre"), "配方");
  assert.equal(catalog.item("item_recipe_echo_sabre"), "图纸（回音战刃）");
  assert.equal(catalog.asset("item", "recipe_echo_sabre"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_echo_sabre"), "recipe echo sabre");
  assert.equal(legacy.asset("item", "item_recipe_echo_sabre"), "assets/item-recipe_echo_sabre.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
