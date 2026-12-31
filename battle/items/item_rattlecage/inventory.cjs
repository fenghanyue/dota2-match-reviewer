// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_rattlecage"));
  assert.equal(labels.itemChoice("item_rattlecage"), true);
  assert.equal(labels.equipmentPriority("rattlecage"), 2);
  assert.equal(labels.purchaseNote("rattlecage"), "");
  assert.equal(catalog.item("item_rattlecage"), "回响之笼");
  assert.equal(catalog.asset("item", "rattlecage"), "assets/catalog/item-rattlecage.webp");
  assert.equal(legacy.item("rattlecage"), "rattlecage");
  assert.equal(legacy.asset("item", "item_rattlecage"), "assets/item-rattlecage.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
