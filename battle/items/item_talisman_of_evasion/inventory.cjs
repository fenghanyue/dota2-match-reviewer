// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_talisman_of_evasion"));
  assert.equal(labels.itemChoice("item_talisman_of_evasion"), true);
  assert.equal(labels.equipmentPriority("talisman_of_evasion"), 1);
  assert.equal(labels.purchaseNote("talisman_of_evasion"), "");
  assert.equal(catalog.item("item_talisman_of_evasion"), "闪避护符");
  assert.equal(catalog.asset("item", "talisman_of_evasion"), "assets/catalog/item-talisman_of_evasion.webp");
  assert.equal(legacy.item("talisman_of_evasion"), "talisman of evasion");
  assert.equal(legacy.asset("item", "item_talisman_of_evasion"), "assets/item-talisman_of_evasion.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
