// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_flying_courier"));
  assert.equal(labels.itemChoice("item_flying_courier"), true);
  assert.equal(labels.equipmentPriority("flying_courier"), 0);
  assert.equal(labels.purchaseNote("flying_courier"), "");
  assert.equal(catalog.item("item_flying_courier"), "飞行信使");
  assert.equal(catalog.asset("item", "flying_courier"), "assets/catalog/item-flying_courier.webp");
  assert.equal(legacy.item("flying_courier"), "flying courier");
  assert.equal(legacy.asset("item", "item_flying_courier"), "assets/item-flying_courier.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
