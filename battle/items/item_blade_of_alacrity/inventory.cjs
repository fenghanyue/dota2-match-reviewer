// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_blade_of_alacrity"));
  assert.equal(labels.itemChoice("item_blade_of_alacrity"), true);
  assert.equal(labels.equipmentPriority("blade_of_alacrity"), 1);
  assert.equal(labels.purchaseNote("blade_of_alacrity"), "");
  assert.equal(catalog.item("item_blade_of_alacrity"), "欢欣之刃");
  assert.equal(catalog.asset("item", "blade_of_alacrity"), "assets/catalog/item-blade_of_alacrity.webp");
  assert.equal(legacy.item("blade_of_alacrity"), "blade of alacrity");
  assert.equal(legacy.asset("item", "item_blade_of_alacrity"), "assets/item-blade_of_alacrity.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
