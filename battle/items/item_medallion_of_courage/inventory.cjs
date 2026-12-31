// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_medallion_of_courage"));
  assert.equal(labels.itemChoice("item_medallion_of_courage"), true);
  assert.equal(labels.equipmentPriority("medallion_of_courage"), 2);
  assert.equal(labels.purchaseNote("medallion_of_courage"), "");
  assert.equal(catalog.item("item_medallion_of_courage"), "勇气勋章");
  assert.equal(catalog.asset("item", "medallion_of_courage"), "assets/catalog/item-medallion_of_courage.webp");
  assert.equal(legacy.item("medallion_of_courage"), "medallion of courage");
  assert.equal(legacy.asset("item", "item_medallion_of_courage"), "assets/item-medallion_of_courage.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
