// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_circlet"));
  assert.equal(labels.itemChoice("item_circlet"), true);
  assert.equal(labels.equipmentPriority("circlet"), 1);
  assert.equal(labels.purchaseNote("circlet"), "");
  assert.equal(catalog.item("item_circlet"), "圆环");
  assert.equal(catalog.asset("item", "circlet"), "assets/catalog/item-circlet.webp");
  assert.equal(legacy.item("circlet"), "头环");
  assert.equal(legacy.asset("item", "item_circlet"), "assets/item-circlet.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
