// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_searing_signet"));
  assert.equal(labels.itemChoice("item_searing_signet"), true);
  assert.equal(labels.equipmentPriority("searing_signet"), 2);
  assert.equal(labels.purchaseNote("searing_signet"), "");
  assert.equal(catalog.item("item_searing_signet"), "炽热纹章");
  assert.equal(catalog.asset("item", "searing_signet"), "assets/catalog/item-searing_signet.webp");
  assert.equal(legacy.item("searing_signet"), "searing signet");
  assert.equal(legacy.asset("item", "item_searing_signet"), "assets/item-searing_signet.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
