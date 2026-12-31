// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_pogo_stick"));
  assert.equal(labels.itemChoice("item_pogo_stick"), true);
  assert.equal(labels.equipmentPriority("pogo_stick"), 2);
  assert.equal(labels.purchaseNote("pogo_stick"), "");
  assert.equal(catalog.item("item_pogo_stick"), "杂技玩具");
  assert.equal(catalog.asset("item", "pogo_stick"), "assets/catalog/item-pogo_stick.webp");
  assert.equal(legacy.item("pogo_stick"), "pogo stick");
  assert.equal(legacy.asset("item", "item_pogo_stick"), "assets/item-pogo_stick.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
