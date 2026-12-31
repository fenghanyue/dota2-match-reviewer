// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ring_of_basilius"));
  assert.equal(labels.itemChoice("item_ring_of_basilius"), true);
  assert.equal(labels.equipmentPriority("ring_of_basilius"), 2);
  assert.equal(labels.purchaseNote("ring_of_basilius"), "");
  assert.equal(catalog.item("item_ring_of_basilius"), "王者之戒");
  assert.equal(catalog.asset("item", "ring_of_basilius"), "assets/catalog/item-ring_of_basilius.webp");
  assert.equal(legacy.item("ring_of_basilius"), "ring of basilius");
  assert.equal(legacy.asset("item", "item_ring_of_basilius"), "assets/item-ring_of_basilius.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
