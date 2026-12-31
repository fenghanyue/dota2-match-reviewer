// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_kaya"));
  assert.equal(labels.itemChoice("item_kaya"), true);
  assert.equal(labels.equipmentPriority("kaya"), 2);
  assert.equal(labels.purchaseNote("kaya"), "");
  assert.equal(catalog.item("item_kaya"), "慧光");
  assert.equal(catalog.asset("item", "kaya"), "assets/catalog/item-kaya.webp");
  assert.equal(legacy.item("kaya"), "kaya");
  assert.equal(legacy.asset("item", "item_kaya"), "assets/item-kaya.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
