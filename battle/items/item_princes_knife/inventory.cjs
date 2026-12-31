// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_princes_knife"));
  assert.equal(labels.itemChoice("item_princes_knife"), true);
  assert.equal(labels.equipmentPriority("princes_knife"), 2);
  assert.equal(labels.purchaseNote("princes_knife"), "");
  assert.equal(catalog.item("item_princes_knife"), "亲王短刀");
  assert.equal(catalog.asset("item", "princes_knife"), "assets/catalog/item-princes_knife.webp");
  assert.equal(legacy.item("princes_knife"), "princes knife");
  assert.equal(legacy.asset("item", "item_princes_knife"), "assets/item-princes_knife.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
