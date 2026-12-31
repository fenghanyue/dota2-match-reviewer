// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_disperser"));
  assert.equal(labels.itemChoice("item_disperser"), true);
  assert.equal(labels.equipmentPriority("disperser"), 2);
  assert.equal(labels.purchaseNote("disperser"), "");
  assert.equal(catalog.item("item_disperser"), "散魂剑");
  assert.equal(catalog.asset("item", "disperser"), "assets/catalog/item-disperser.webp");
  assert.equal(legacy.item("disperser"), "disperser");
  assert.equal(legacy.asset("item", "item_disperser"), "assets/item-disperser.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
