// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_manta"));
  assert.equal(labels.itemChoice("item_manta"), true);
  assert.equal(labels.equipmentPriority("manta"), 2);
  assert.equal(labels.purchaseNote("manta"), "");
  assert.equal(catalog.item("item_manta"), "幻影斧");
  assert.equal(catalog.asset("item", "manta"), "assets/catalog/item-manta.webp");
  assert.equal(legacy.item("manta"), "manta");
  assert.equal(legacy.asset("item", "item_manta"), "assets/item-manta.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
