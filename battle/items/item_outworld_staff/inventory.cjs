// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_outworld_staff"));
  assert.equal(labels.itemChoice("item_outworld_staff"), true);
  assert.equal(labels.equipmentPriority("outworld_staff"), 2);
  assert.equal(labels.purchaseNote("outworld_staff"), "");
  assert.equal(catalog.item("item_outworld_staff"), "殁境法杖");
  assert.equal(catalog.asset("item", "outworld_staff"), "assets/catalog/item-outworld_staff.webp");
  assert.equal(legacy.item("outworld_staff"), "outworld staff");
  assert.equal(legacy.asset("item", "item_outworld_staff"), "assets/item-outworld_staff.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
