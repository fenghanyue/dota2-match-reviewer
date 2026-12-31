// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_skypiercer"));
  assert.equal(labels.itemChoice("item_skypiercer"), true);
  assert.equal(labels.equipmentPriority("skypiercer"), 2);
  assert.equal(labels.purchaseNote("skypiercer"), "");
  assert.equal(catalog.item("item_skypiercer"), "破天之矛");
  assert.equal(catalog.asset("item", "skypiercer"), "assets/catalog/item-skypiercer.webp");
  assert.equal(legacy.item("skypiercer"), "skypiercer");
  assert.equal(legacy.asset("item", "item_skypiercer"), "assets/item-skypiercer.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
