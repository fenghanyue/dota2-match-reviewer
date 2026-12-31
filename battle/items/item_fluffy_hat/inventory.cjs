// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_fluffy_hat"));
  assert.equal(labels.itemChoice("item_fluffy_hat"), true);
  assert.equal(labels.equipmentPriority("fluffy_hat"), 1);
  assert.equal(labels.purchaseNote("fluffy_hat"), "");
  assert.equal(catalog.item("item_fluffy_hat"), "毛毛帽");
  assert.equal(catalog.asset("item", "fluffy_hat"), "assets/catalog/item-fluffy_hat.webp");
  assert.equal(legacy.item("fluffy_hat"), "fluffy hat");
  assert.equal(legacy.asset("item", "item_fluffy_hat"), "assets/item-fluffy_hat.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
