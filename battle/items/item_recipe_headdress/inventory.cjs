// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_headdress"));
  assert.equal(labels.itemChoice("item_recipe_headdress"), false);
  assert.equal(labels.equipmentPriority("recipe_headdress"), 0);
  assert.equal(labels.purchaseNote("recipe_headdress"), "配方");
  assert.equal(catalog.item("item_recipe_headdress"), "图纸（恢复头巾）");
  assert.equal(catalog.asset("item", "recipe_headdress"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_headdress"), "recipe headdress");
  assert.equal(legacy.asset("item", "item_recipe_headdress"), "assets/item-recipe_headdress.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
