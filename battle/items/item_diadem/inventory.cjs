// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_diadem"));
  assert.equal(labels.itemChoice("item_diadem"), true);
  assert.equal(labels.equipmentPriority("diadem"), 2);
  assert.equal(labels.purchaseNote("diadem"), "");
  assert.equal(catalog.item("item_diadem"), "宝冕");
  assert.equal(catalog.asset("item", "diadem"), "assets/catalog/item-diadem.webp");
  assert.equal(legacy.item("diadem"), "diadem");
  assert.equal(legacy.asset("item", "item_diadem"), "assets/item-diadem.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
