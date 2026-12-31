// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_wind_lace"));
  assert.equal(labels.itemChoice("item_wind_lace"), true);
  assert.equal(labels.equipmentPriority("wind_lace"), 1);
  assert.equal(labels.purchaseNote("wind_lace"), "");
  assert.equal(catalog.item("item_wind_lace"), "风灵之纹");
  assert.equal(catalog.asset("item", "wind_lace"), "assets/catalog/item-wind_lace.webp");
  assert.equal(legacy.item("wind_lace"), "wind lace");
  assert.equal(legacy.asset("item", "item_wind_lace"), "assets/item-wind_lace.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
