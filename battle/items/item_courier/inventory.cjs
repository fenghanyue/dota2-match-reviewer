// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_courier"));
  assert.equal(labels.itemChoice("item_courier"), true);
  assert.equal(labels.equipmentPriority("courier"), 0);
  assert.equal(labels.purchaseNote("courier"), "");
  assert.equal(catalog.item("item_courier"), "动物信使");
  assert.equal(catalog.asset("item", "courier"), "assets/catalog/item-courier.webp");
  assert.equal(legacy.item("courier"), "courier");
  assert.equal(legacy.asset("item", "item_courier"), "assets/item-courier.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
