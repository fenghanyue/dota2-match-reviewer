// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ward_observer"));
  assert.equal(labels.itemChoice("item_ward_observer"), true);
  assert.equal(labels.equipmentPriority("ward_observer"), 0);
  assert.equal(labels.purchaseNote("ward_observer"), "");
  assert.equal(catalog.item("item_ward_observer"), "侦察守卫");
  assert.equal(catalog.asset("item", "ward_observer"), "assets/catalog/item-ward_observer.webp");
  assert.equal(legacy.item("ward_observer"), "侦察守卫");
  assert.equal(legacy.asset("item", "item_ward_observer"), "assets/item-ward_observer.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
