// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_iron_talon"));
  assert.equal(labels.itemChoice("item_recipe_iron_talon"), false);
  assert.equal(labels.equipmentPriority("recipe_iron_talon"), 0);
  assert.equal(labels.purchaseNote("recipe_iron_talon"), "配方");
  assert.equal(catalog.item("item_recipe_iron_talon"), "图纸（寒铁钢爪）");
  assert.equal(catalog.asset("item", "recipe_iron_talon"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_iron_talon"), "recipe iron talon");
  assert.equal(legacy.asset("item", "item_recipe_iron_talon"), "assets/item-recipe_iron_talon.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
