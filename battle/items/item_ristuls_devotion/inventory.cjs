// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ristuls_devotion"));
  assert.equal(labels.itemChoice("item_ristuls_devotion"), true);
  assert.equal(labels.equipmentPriority("ristuls_devotion"), 2);
  assert.equal(labels.purchaseNote("ristuls_devotion"), "");
  assert.equal(catalog.item("item_ristuls_devotion"), "瑞斯图尔的奉献");
  assert.equal(catalog.asset("item", "ristuls_devotion"), "assets/catalog/item-ristuls_devotion.webp");
  assert.equal(legacy.item("ristuls_devotion"), "ristuls devotion");
  assert.equal(legacy.asset("item", "item_ristuls_devotion"), "assets/item-ristuls_devotion.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
