// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_satanic"));
  assert.equal(labels.itemChoice("item_recipe_satanic"), false);
  assert.equal(labels.equipmentPriority("recipe_satanic"), 0);
  assert.equal(labels.purchaseNote("recipe_satanic"), "配方");
  assert.equal(catalog.item("item_recipe_satanic"), "图纸（撒旦之邪力）");
  assert.equal(catalog.asset("item", "recipe_satanic"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_satanic"), "recipe satanic");
  assert.equal(legacy.asset("item", "item_recipe_satanic"), "assets/item-recipe_satanic.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
