// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_mysterious_hat"));
  assert.equal(labels.itemChoice("item_mysterious_hat"), true);
  assert.equal(labels.equipmentPriority("mysterious_hat"), 2);
  assert.equal(labels.purchaseNote("mysterious_hat"), "");
  assert.equal(catalog.item("item_mysterious_hat"), "仙灵饰品");
  assert.equal(catalog.asset("item", "mysterious_hat"), "assets/catalog/item-mysterious_hat.webp");
  assert.equal(legacy.item("mysterious_hat"), "mysterious hat");
  assert.equal(legacy.asset("item", "item_mysterious_hat"), "assets/item-mysterious_hat.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
