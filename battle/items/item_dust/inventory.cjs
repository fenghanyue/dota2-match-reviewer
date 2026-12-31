// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_dust"));
  assert.equal(labels.itemChoice("item_dust"), true);
  assert.equal(labels.equipmentPriority("dust"), 0);
  assert.equal(labels.purchaseNote("dust"), "");
  assert.equal(catalog.item("item_dust"), "显影之尘");
  assert.equal(catalog.asset("item", "dust"), "assets/catalog/item-dust.webp");
  assert.equal(legacy.item("dust"), "dust");
  assert.equal(legacy.asset("item", "item_dust"), "assets/item-dust.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
