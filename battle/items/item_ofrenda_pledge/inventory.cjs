// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ofrenda_pledge"));
  assert.equal(labels.itemChoice("item_ofrenda_pledge"), true);
  assert.equal(labels.equipmentPriority("ofrenda_pledge"), 2);
  assert.equal(labels.purchaseNote("ofrenda_pledge"), "");
  assert.equal(catalog.item("item_ofrenda_pledge"), "先祖的财富");
  assert.equal(catalog.asset("item", "ofrenda_pledge"), "assets/catalog/item-ofrenda_pledge.webp");
  assert.equal(legacy.item("ofrenda_pledge"), "ofrenda pledge");
  assert.equal(legacy.asset("item", "item_ofrenda_pledge"), "assets/item-ofrenda_pledge.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
