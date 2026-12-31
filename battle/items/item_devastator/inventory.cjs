// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_devastator"));
  assert.equal(labels.itemChoice("item_devastator"), true);
  assert.equal(labels.equipmentPriority("devastator"), 2);
  assert.equal(labels.purchaseNote("devastator"), "");
  assert.equal(catalog.item("item_devastator"), "圣斧");
  assert.equal(catalog.asset("item", "devastator"), "assets/catalog/item-devastator.webp");
  assert.equal(legacy.item("devastator"), "devastator");
  assert.equal(legacy.asset("item", "item_devastator"), "assets/item-devastator.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
