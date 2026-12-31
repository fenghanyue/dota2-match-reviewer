// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_recipe_swift_blink"));
  assert.equal(labels.itemChoice("item_recipe_swift_blink"), false);
  assert.equal(labels.equipmentPriority("recipe_swift_blink"), 0);
  assert.equal(labels.purchaseNote("recipe_swift_blink"), "配方");
  assert.equal(catalog.item("item_recipe_swift_blink"), "图纸（迅疾闪光）");
  assert.equal(catalog.asset("item", "recipe_swift_blink"), "assets/catalog/item-recipe.webp");
  assert.equal(legacy.item("recipe_swift_blink"), "recipe swift blink");
  assert.equal(legacy.asset("item", "item_recipe_swift_blink"), "assets/item-recipe_swift_blink.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, itemChoice: () => true}};
}

module.exports = {verify, invalid};
