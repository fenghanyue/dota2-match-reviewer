// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ring_of_aquila"));
  assert.equal(labels.itemChoice("item_ring_of_aquila"), true);
  assert.equal(labels.equipmentPriority("ring_of_aquila"), 2);
  assert.equal(labels.purchaseNote("ring_of_aquila"), "");
  assert.equal(catalog.item("item_ring_of_aquila"), "天鹰之戒");
  assert.equal(catalog.asset("item", "ring_of_aquila"), "assets/catalog/item-ring_of_aquila.webp");
  assert.equal(legacy.item("ring_of_aquila"), "ring of aquila");
  assert.equal(legacy.asset("item", "item_ring_of_aquila"), "assets/item-ring_of_aquila.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
