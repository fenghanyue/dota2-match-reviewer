// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_essence_ring"));
  assert.equal(labels.itemChoice("item_essence_ring"), true);
  assert.equal(labels.equipmentPriority("essence_ring"), 2);
  assert.equal(labels.purchaseNote("essence_ring"), "");
  assert.equal(catalog.item("item_essence_ring"), "精华指环");
  assert.equal(catalog.asset("item", "essence_ring"), "assets/catalog/item-essence_ring.webp");
  assert.equal(legacy.item("essence_ring"), "essence ring");
  assert.equal(legacy.asset("item", "item_essence_ring"), "assets/item-essence_ring.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
