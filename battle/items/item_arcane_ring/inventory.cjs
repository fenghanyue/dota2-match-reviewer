// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_arcane_ring"));
  assert.equal(labels.itemChoice("item_arcane_ring"), true);
  assert.equal(labels.equipmentPriority("arcane_ring"), 2);
  assert.equal(labels.purchaseNote("arcane_ring"), "");
  assert.equal(catalog.item("item_arcane_ring"), "奥术指环");
  assert.equal(catalog.asset("item", "arcane_ring"), "assets/catalog/item-arcane_ring.webp");
  assert.equal(legacy.item("arcane_ring"), "arcane ring");
  assert.equal(legacy.asset("item", "item_arcane_ring"), "assets/item-arcane_ring.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
