// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_kaya_and_sange"));
  assert.equal(labels.itemChoice("item_kaya_and_sange"), true);
  assert.equal(labels.equipmentPriority("kaya_and_sange"), 2);
  assert.equal(labels.purchaseNote("kaya_and_sange"), "");
  assert.equal(catalog.item("item_kaya_and_sange"), "散慧对剑");
  assert.equal(catalog.asset("item", "kaya_and_sange"), "assets/catalog/item-kaya_and_sange.webp");
  assert.equal(legacy.item("kaya_and_sange"), "kaya and sange");
  assert.equal(legacy.asset("item", "item_kaya_and_sange"), "assets/item-kaya_and_sange.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
