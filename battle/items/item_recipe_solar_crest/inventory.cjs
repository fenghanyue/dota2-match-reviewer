// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_solar_crest"));
  assert.equal(labels.itemChoice("item_recipe_solar_crest"), false);
  assert.equal(labels.equipmentPriority("recipe_solar_crest"), 0);
  assert.equal(labels.purchaseNote("recipe_solar_crest"), "配方");
  assert.equal(catalog.item("item_recipe_solar_crest"), "图纸（炎阳纹章）");
  assert.equal(catalog.asset("item", "recipe_solar_crest"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_solar_crest"), "recipe solar crest");
  assert.equal(legacy.asset("item", "item_recipe_solar_crest"), "assets/item-recipe_solar_crest.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
