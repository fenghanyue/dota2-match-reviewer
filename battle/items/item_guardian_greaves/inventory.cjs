// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_guardian_greaves"));
  assert.equal(labels.itemChoice("item_guardian_greaves"), true);
  assert.equal(labels.equipmentPriority("guardian_greaves"), 2);
  assert.equal(labels.purchaseNote("guardian_greaves"), "");
  assert.equal(catalog.item("item_guardian_greaves"), "卫士胫甲");
  assert.equal(catalog.asset("item", "guardian_greaves"), "assets/catalog/item-guardian_greaves.webp");
  assert.equal(legacy.item("guardian_greaves"), "guardian greaves");
  assert.equal(legacy.asset("item", "item_guardian_greaves"), "assets/item-guardian_greaves.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
