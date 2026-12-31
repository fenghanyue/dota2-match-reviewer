// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_caduceus"));
  assert.equal(labels.itemChoice("item_recipe_caduceus"), false);
  assert.equal(labels.equipmentPriority("recipe_caduceus"), 0);
  assert.equal(labels.purchaseNote("recipe_caduceus"), "配方");
  assert.equal(catalog.item("item_recipe_caduceus"), "图纸（双蛇杖）");
  assert.equal(catalog.asset("item", "recipe_caduceus"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_caduceus"), "recipe caduceus");
  assert.equal(legacy.asset("item", "item_recipe_caduceus"), "assets/item-recipe_caduceus.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
