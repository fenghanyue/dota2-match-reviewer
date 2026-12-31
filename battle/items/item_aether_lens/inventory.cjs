// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_aether_lens"));
  assert.equal(labels.itemChoice("item_aether_lens"), true);
  assert.equal(labels.equipmentPriority("aether_lens"), 2);
  assert.equal(labels.purchaseNote("aether_lens"), "");
  assert.equal(catalog.item("item_aether_lens"), "以太透镜");
  assert.equal(catalog.asset("item", "aether_lens"), "assets/catalog/item-aether_lens.webp");
  assert.equal(legacy.item("aether_lens"), "aether lens");
  assert.equal(legacy.asset("item", "item_aether_lens"), "assets/item-aether_lens.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
