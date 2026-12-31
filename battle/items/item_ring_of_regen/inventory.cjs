// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ring_of_regen"));
  assert.equal(labels.itemChoice("item_ring_of_regen"), true);
  assert.equal(labels.equipmentPriority("ring_of_regen"), 2);
  assert.equal(labels.purchaseNote("ring_of_regen"), "");
  assert.equal(catalog.item("item_ring_of_regen"), "回复戒指");
  assert.equal(catalog.asset("item", "ring_of_regen"), "assets/catalog/item-ring_of_regen.webp");
  assert.equal(legacy.item("ring_of_regen"), "ring of regen");
  assert.equal(legacy.asset("item", "item_ring_of_regen"), "assets/item-ring_of_regen.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
