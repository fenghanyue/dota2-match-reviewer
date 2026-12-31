// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_blades_of_attack"));
  assert.equal(labels.itemChoice("item_blades_of_attack"), true);
  assert.equal(labels.equipmentPriority("blades_of_attack"), 1);
  assert.equal(labels.purchaseNote("blades_of_attack"), "");
  assert.equal(catalog.item("item_blades_of_attack"), "攻击之爪");
  assert.equal(catalog.asset("item", "blades_of_attack"), "assets/catalog/item-blades_of_attack.webp");
  assert.equal(legacy.item("blades_of_attack"), "blades of attack");
  assert.equal(legacy.asset("item", "item_blades_of_attack"), "assets/item-blades_of_attack.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
