// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_cornucopia"));
  assert.equal(labels.itemChoice("item_cornucopia"), true);
  assert.equal(labels.equipmentPriority("cornucopia"), 2);
  assert.equal(labels.purchaseNote("cornucopia"), "");
  assert.equal(catalog.item("item_cornucopia"), "丰饶之环");
  assert.equal(catalog.asset("item", "cornucopia"), "assets/catalog/item-cornucopia.webp");
  assert.equal(legacy.item("cornucopia"), "cornucopia");
  assert.equal(legacy.asset("item", "item_cornucopia"), "assets/item-cornucopia.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
