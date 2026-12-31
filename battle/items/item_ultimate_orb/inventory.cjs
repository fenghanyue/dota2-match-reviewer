// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ultimate_orb"));
  assert.equal(labels.itemChoice("item_ultimate_orb"), true);
  assert.equal(labels.equipmentPriority("ultimate_orb"), 1);
  assert.equal(labels.purchaseNote("ultimate_orb"), "");
  assert.equal(catalog.item("item_ultimate_orb"), "极限法球");
  assert.equal(catalog.asset("item", "ultimate_orb"), "assets/catalog/item-ultimate_orb.webp");
  assert.equal(legacy.item("ultimate_orb"), "ultimate orb");
  assert.equal(legacy.asset("item", "item_ultimate_orb"), "assets/item-ultimate_orb.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
