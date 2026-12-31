// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_horn_of_battle"));
  assert.equal(labels.itemChoice("item_horn_of_battle"), true);
  assert.equal(labels.equipmentPriority("horn_of_battle"), 2);
  assert.equal(labels.purchaseNote("horn_of_battle"), "");
  assert.equal(catalog.item("item_horn_of_battle"), "战斗号角");
  assert.equal(catalog.asset("item", "horn_of_battle"), "assets/catalog/item-horn_of_battle.webp");
  assert.equal(legacy.item("horn_of_battle"), "horn of battle");
  assert.equal(legacy.asset("item", "item_horn_of_battle"), "assets/item-horn_of_battle.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
