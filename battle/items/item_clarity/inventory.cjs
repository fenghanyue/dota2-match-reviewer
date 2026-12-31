// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_clarity"));
  assert.equal(labels.itemChoice("item_clarity"), true);
  assert.equal(labels.equipmentPriority("clarity"), 0);
  assert.equal(labels.purchaseNote("clarity"), "");
  assert.equal(catalog.item("item_clarity"), "净化药水");
  assert.equal(catalog.asset("item", "clarity"), "assets/catalog/item-clarity.webp");
  assert.equal(legacy.item("clarity"), "clarity");
  assert.equal(legacy.asset("item", "item_clarity"), "assets/item-clarity.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
