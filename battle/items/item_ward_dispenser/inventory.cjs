// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ward_dispenser"));
  assert.equal(labels.itemChoice("item_ward_dispenser"), true);
  assert.equal(labels.equipmentPriority("ward_dispenser"), 0);
  assert.equal(labels.purchaseNote("ward_dispenser"), "合并");
  assert.equal(catalog.item("item_ward_dispenser"), "侦察·岗哨守卫");
  assert.equal(catalog.asset("item", "ward_dispenser"), "assets/catalog/item-ward_dispenser.webp");
  assert.equal(legacy.item("ward_dispenser"), "ward dispenser");
  assert.equal(legacy.asset("item", "item_ward_dispenser"), "assets/item-ward_dispenser.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, purchaseNote: () => ''}};
}

module.exports = {verify, invalid};
