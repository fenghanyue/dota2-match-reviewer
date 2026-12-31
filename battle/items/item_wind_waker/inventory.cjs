// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_wind_waker"));
  assert.equal(labels.itemChoice("item_wind_waker"), true);
  assert.equal(labels.equipmentPriority("wind_waker"), 2);
  assert.equal(labels.purchaseNote("wind_waker"), "");
  assert.equal(catalog.item("item_wind_waker"), "风之杖");
  assert.equal(catalog.asset("item", "wind_waker"), "assets/catalog/item-wind_waker.webp");
  assert.equal(legacy.item("wind_waker"), "wind waker");
  assert.equal(legacy.asset("item", "item_wind_waker"), "assets/item-wind_waker.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
