// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ascetic_cap"));
  assert.equal(labels.itemChoice("item_ascetic_cap"), true);
  assert.equal(labels.equipmentPriority("ascetic_cap"), 2);
  assert.equal(labels.purchaseNote("ascetic_cap"), "");
  assert.equal(catalog.item("item_ascetic_cap"), "简朴短帽");
  assert.equal(catalog.asset("item", "ascetic_cap"), "assets/catalog/item-ascetic_cap.webp");
  assert.equal(legacy.item("ascetic_cap"), "ascetic cap");
  assert.equal(legacy.asset("item", "item_ascetic_cap"), "assets/item-ascetic_cap.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
