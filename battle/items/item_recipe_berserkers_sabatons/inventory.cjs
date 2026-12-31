// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_berserkers_sabatons"));
  assert.equal(labels.itemChoice("item_recipe_berserkers_sabatons"), false);
  assert.equal(labels.equipmentPriority("recipe_berserkers_sabatons"), 0);
  assert.equal(labels.purchaseNote("recipe_berserkers_sabatons"), "配方");
  assert.equal(catalog.item("item_recipe_berserkers_sabatons"), "图纸（莫尔迪基安的护足）");
  assert.equal(catalog.asset("item", "recipe_berserkers_sabatons"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_berserkers_sabatons"), "recipe berserkers sabatons");
  assert.equal(legacy.asset("item", "item_recipe_berserkers_sabatons"), "assets/item-recipe_berserkers_sabatons.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
