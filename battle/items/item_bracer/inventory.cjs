// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_bracer"));
  assert.equal(labels.itemChoice("item_bracer"), true);
  assert.equal(labels.equipmentPriority("bracer"), 2);
  assert.equal(labels.purchaseNote("bracer"), "");
  assert.equal(catalog.item("item_bracer"), "护腕");
  assert.equal(catalog.asset("item", "bracer"), "assets/catalog/item-bracer.webp");
  assert.equal(legacy.item("bracer"), "bracer");
  assert.equal(legacy.asset("item", "item_bracer"), "assets/item-bracer.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
