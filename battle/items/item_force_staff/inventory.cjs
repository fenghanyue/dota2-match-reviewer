// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_force_staff"));
  assert.equal(labels.itemChoice("item_force_staff"), true);
  assert.equal(labels.equipmentPriority("force_staff"), 2);
  assert.equal(labels.purchaseNote("force_staff"), "");
  assert.equal(catalog.item("item_force_staff"), "原力法杖");
  assert.equal(catalog.asset("item", "force_staff"), "assets/catalog/item-force_staff.webp");
  assert.equal(legacy.item("force_staff"), "force staff");
  assert.equal(legacy.asset("item", "item_force_staff"), "assets/item-force_staff.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
