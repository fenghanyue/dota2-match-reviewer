// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_greater_famango"));
  assert.equal(labels.itemChoice("item_greater_famango"), true);
  assert.equal(labels.equipmentPriority("greater_famango"), 0);
  assert.equal(labels.purchaseNote("greater_famango"), "");
  assert.equal(catalog.item("item_greater_famango"), "巨大疗伤莲花");
  assert.equal(catalog.asset("item", "greater_famango"), "assets/catalog/item-greater_famango.webp");
  assert.equal(legacy.item("greater_famango"), "greater famango");
  assert.equal(legacy.asset("item", "item_greater_famango"), "assets/item-greater_famango.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
