// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_oblivion_staff"));
  assert.equal(labels.itemChoice("item_oblivion_staff"), true);
  assert.equal(labels.equipmentPriority("oblivion_staff"), 2);
  assert.equal(labels.purchaseNote("oblivion_staff"), "");
  assert.equal(catalog.item("item_oblivion_staff"), "空明杖");
  assert.equal(catalog.asset("item", "oblivion_staff"), "assets/catalog/item-oblivion_staff.webp");
  assert.equal(legacy.item("oblivion_staff"), "oblivion staff");
  assert.equal(legacy.asset("item", "item_oblivion_staff"), "assets/item-oblivion_staff.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
