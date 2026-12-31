// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_crippling_crossbow"));
  assert.equal(labels.itemChoice("item_crippling_crossbow"), true);
  assert.equal(labels.equipmentPriority("crippling_crossbow"), 2);
  assert.equal(labels.purchaseNote("crippling_crossbow"), "");
  assert.equal(catalog.item("item_crippling_crossbow"), "致残之弩");
  assert.equal(catalog.asset("item", "crippling_crossbow"), "assets/catalog/item-crippling_crossbow.webp");
  assert.equal(legacy.item("crippling_crossbow"), "crippling crossbow");
  assert.equal(legacy.asset("item", "item_crippling_crossbow"), "assets/item-crippling_crossbow.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
