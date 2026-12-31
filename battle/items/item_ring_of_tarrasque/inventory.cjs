// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ring_of_tarrasque"));
  assert.equal(labels.itemChoice("item_ring_of_tarrasque"), true);
  assert.equal(labels.equipmentPriority("ring_of_tarrasque"), 2);
  assert.equal(labels.purchaseNote("ring_of_tarrasque"), "");
  assert.equal(catalog.item("item_ring_of_tarrasque"), "恐鳌之戒");
  assert.equal(catalog.asset("item", "ring_of_tarrasque"), "assets/catalog/item-ring_of_tarrasque.webp");
  assert.equal(legacy.item("ring_of_tarrasque"), "ring of tarrasque");
  assert.equal(legacy.asset("item", "item_ring_of_tarrasque"), "assets/item-ring_of_tarrasque.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
