// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_great_famango"));
  assert.equal(labels.itemChoice("item_great_famango"), true);
  assert.equal(labels.equipmentPriority("great_famango"), 0);
  assert.equal(labels.purchaseNote("great_famango"), "");
  assert.equal(catalog.item("item_great_famango"), "大疗伤莲花");
  assert.equal(catalog.asset("item", "great_famango"), "assets/catalog/item-great_famango.webp");
  assert.equal(legacy.item("great_famango"), "great famango");
  assert.equal(legacy.asset("item", "item_great_famango"), "assets/item-great_famango.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
