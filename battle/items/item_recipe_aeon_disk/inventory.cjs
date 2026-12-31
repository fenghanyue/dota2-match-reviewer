// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_aeon_disk"));
  assert.equal(labels.itemChoice("item_recipe_aeon_disk"), false);
  assert.equal(labels.equipmentPriority("recipe_aeon_disk"), 0);
  assert.equal(labels.purchaseNote("recipe_aeon_disk"), "配方");
  assert.equal(catalog.item("item_recipe_aeon_disk"), "图纸（永恒之盘）");
  assert.equal(catalog.asset("item", "recipe_aeon_disk"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_aeon_disk"), "recipe aeon disk");
  assert.equal(legacy.asset("item", "item_recipe_aeon_disk"), "assets/item-recipe_aeon_disk.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
