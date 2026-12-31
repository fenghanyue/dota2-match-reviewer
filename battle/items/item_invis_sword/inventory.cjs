// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_invis_sword"));
  assert.equal(labels.itemChoice("item_invis_sword"), true);
  assert.equal(labels.equipmentPriority("invis_sword"), 2);
  assert.equal(labels.purchaseNote("invis_sword"), "");
  assert.equal(catalog.item("item_invis_sword"), "影刃");
  assert.equal(catalog.asset("item", "invis_sword"), "assets/catalog/item-invis_sword.webp");
  assert.equal(legacy.item("invis_sword"), "invis sword");
  assert.equal(legacy.asset("item", "item_invis_sword"), "assets/item-invis_sword.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
