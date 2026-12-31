// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_jidi_pollen_bag"));
  assert.equal(labels.itemChoice("item_jidi_pollen_bag"), true);
  assert.equal(labels.equipmentPriority("jidi_pollen_bag"), 2);
  assert.equal(labels.purchaseNote("jidi_pollen_bag"), "");
  assert.equal(catalog.item("item_jidi_pollen_bag"), "基迪花粉袋");
  assert.equal(catalog.asset("item", "jidi_pollen_bag"), "assets/catalog/item-jidi_pollen_bag.webp");
  assert.equal(legacy.item("jidi_pollen_bag"), "jidi pollen bag");
  assert.equal(legacy.asset("item", "item_jidi_pollen_bag"), "assets/item-jidi_pollen_bag.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
