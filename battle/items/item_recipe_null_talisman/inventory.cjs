// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_null_talisman"));
  assert.equal(labels.itemChoice("item_recipe_null_talisman"), false);
  assert.equal(labels.equipmentPriority("recipe_null_talisman"), 0);
  assert.equal(labels.purchaseNote("recipe_null_talisman"), "配方");
  assert.equal(catalog.item("item_recipe_null_talisman"), "图纸（空灵挂件）");
  assert.equal(catalog.asset("item", "recipe_null_talisman"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_null_talisman"), "recipe null talisman");
  assert.equal(legacy.asset("item", "item_recipe_null_talisman"), "assets/item-recipe_null_talisman.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
