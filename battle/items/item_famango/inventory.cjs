// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_famango"));
  assert.equal(labels.itemChoice("item_famango"), true);
  assert.equal(labels.equipmentPriority("famango"), 0);
  assert.equal(labels.purchaseNote("famango"), "");
  assert.equal(catalog.item("item_famango"), "疗伤莲花");
  assert.equal(catalog.asset("item", "famango"), "assets/catalog/item-famango.webp");
  assert.equal(legacy.item("famango"), "famango");
  assert.equal(legacy.asset("item", "item_famango"), "assets/item-famango.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
