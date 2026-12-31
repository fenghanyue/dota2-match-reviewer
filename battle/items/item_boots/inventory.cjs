// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_boots"));
  assert.equal(labels.itemChoice("item_boots"), true);
  assert.equal(labels.equipmentPriority("boots"), 2);
  assert.equal(labels.purchaseNote("boots"), "");
  assert.equal(catalog.item("item_boots"), "速度之靴");
  assert.equal(catalog.asset("item", "boots"), "assets/catalog/item-boots.webp");
  assert.equal(legacy.item("boots"), "速度之靴");
  assert.equal(legacy.asset("item", "item_boots"), "assets/item-boots.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
