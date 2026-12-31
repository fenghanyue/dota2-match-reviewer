// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_cyclone"));
  assert.equal(labels.itemChoice("item_recipe_cyclone"), false);
  assert.equal(labels.equipmentPriority("recipe_cyclone"), 0);
  assert.equal(labels.purchaseNote("recipe_cyclone"), "配方");
  assert.equal(catalog.item("item_recipe_cyclone"), "图纸（Eul的神圣法杖）");
  assert.equal(catalog.asset("item", "recipe_cyclone"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_cyclone"), "recipe cyclone");
  assert.equal(legacy.asset("item", "item_recipe_cyclone"), "assets/item-recipe_cyclone.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
