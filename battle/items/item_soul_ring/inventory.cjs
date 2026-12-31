// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_soul_ring"));
  assert.equal(labels.itemChoice("item_soul_ring"), true);
  assert.equal(labels.equipmentPriority("soul_ring"), 2);
  assert.equal(labels.purchaseNote("soul_ring"), "");
  assert.equal(catalog.item("item_soul_ring"), "灵魂之戒");
  assert.equal(catalog.asset("item", "soul_ring"), "assets/catalog/item-soul_ring.webp");
  assert.equal(legacy.item("soul_ring"), "soul ring");
  assert.equal(legacy.asset("item", "item_soul_ring"), "assets/item-soul_ring.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
