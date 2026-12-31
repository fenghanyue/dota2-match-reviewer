// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_red_ledger"));
  assert.equal(labels.itemChoice("item_red_ledger"), true);
  assert.equal(labels.equipmentPriority("red_ledger"), 2);
  assert.equal(labels.purchaseNote("red_ledger"), "");
  assert.equal(catalog.item("item_red_ledger"), "悬红");
  assert.equal(catalog.asset("item", "red_ledger"), "assets/catalog/item-red_ledger.webp");
  assert.equal(legacy.item("red_ledger"), "red ledger");
  assert.equal(legacy.asset("item", "item_red_ledger"), "assets/item-red_ledger.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
