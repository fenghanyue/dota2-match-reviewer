// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_angels_demise"));
  assert.equal(labels.itemChoice("item_recipe_angels_demise"), false);
  assert.equal(labels.equipmentPriority("recipe_angels_demise"), 0);
  assert.equal(labels.purchaseNote("recipe_angels_demise"), "配方");
  assert.equal(catalog.item("item_recipe_angels_demise"), "图纸（绝刃）");
  assert.equal(catalog.asset("item", "recipe_angels_demise"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_angels_demise"), "recipe angels demise");
  assert.equal(legacy.asset("item", "item_recipe_angels_demise"), "assets/item-recipe_angels_demise.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
