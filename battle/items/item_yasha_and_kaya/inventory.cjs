// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_yasha_and_kaya"));
  assert.equal(labels.itemChoice("item_yasha_and_kaya"), true);
  assert.equal(labels.equipmentPriority("yasha_and_kaya"), 2);
  assert.equal(labels.purchaseNote("yasha_and_kaya"), "");
  assert.equal(catalog.item("item_yasha_and_kaya"), "慧夜对剑");
  assert.equal(catalog.asset("item", "yasha_and_kaya"), "assets/catalog/item-yasha_and_kaya.webp");
  assert.equal(legacy.item("yasha_and_kaya"), "yasha and kaya");
  assert.equal(legacy.asset("item", "item_yasha_and_kaya"), "assets/item-yasha_and_kaya.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
