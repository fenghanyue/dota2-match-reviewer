// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_giants_ring"));
  assert.equal(labels.itemChoice("item_giants_ring"), true);
  assert.equal(labels.equipmentPriority("giants_ring"), 2);
  assert.equal(labels.purchaseNote("giants_ring"), "");
  assert.equal(catalog.item("item_giants_ring"), "巨人之戒");
  assert.equal(catalog.asset("item", "giants_ring"), "assets/catalog/item-giants_ring.webp");
  assert.equal(legacy.item("giants_ring"), "giants ring");
  assert.equal(legacy.asset("item", "item_giants_ring"), "assets/item-giants_ring.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
