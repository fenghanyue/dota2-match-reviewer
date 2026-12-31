// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_dagger_of_ristul"));
  assert.equal(labels.itemChoice("item_dagger_of_ristul"), true);
  assert.equal(labels.equipmentPriority("dagger_of_ristul"), 2);
  assert.equal(labels.purchaseNote("dagger_of_ristul"), "");
  assert.equal(catalog.item("item_dagger_of_ristul"), "瑞斯图尔尖匕");
  assert.equal(catalog.asset("item", "dagger_of_ristul"), "assets/catalog/item-dagger_of_ristul.webp");
  assert.equal(legacy.item("dagger_of_ristul"), "dagger of ristul");
  assert.equal(legacy.asset("item", "item_dagger_of_ristul"), "assets/item-dagger_of_ristul.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
