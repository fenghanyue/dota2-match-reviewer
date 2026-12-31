// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_horn_of_battle_greater"));
  assert.equal(labels.itemChoice("item_horn_of_battle_greater"), true);
  assert.equal(labels.equipmentPriority("horn_of_battle_greater"), 2);
  assert.equal(labels.purchaseNote("horn_of_battle_greater"), "");
  assert.equal(catalog.item("item_horn_of_battle_greater"), "大战斗号角");
  assert.equal(catalog.asset("item", "horn_of_battle_greater"), "assets/catalog/item-horn_of_battle_greater.webp");
  assert.equal(legacy.item("horn_of_battle_greater"), "horn of battle greater");
  assert.equal(legacy.asset("item", "item_horn_of_battle_greater"), "assets/item-horn_of_battle_greater.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
