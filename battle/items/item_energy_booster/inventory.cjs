// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_energy_booster"));
  assert.equal(labels.itemChoice("item_energy_booster"), true);
  assert.equal(labels.equipmentPriority("energy_booster"), 1);
  assert.equal(labels.purchaseNote("energy_booster"), "");
  assert.equal(catalog.item("item_energy_booster"), "能量之球");
  assert.equal(catalog.asset("item", "energy_booster"), "assets/catalog/item-energy_booster.webp");
  assert.equal(legacy.item("energy_booster"), "energy booster");
  assert.equal(legacy.asset("item", "item_energy_booster"), "assets/item-energy_booster.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
