// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_broadsword"));
  assert.equal(labels.itemChoice("item_broadsword"), true);
  assert.equal(labels.equipmentPriority("broadsword"), 1);
  assert.equal(labels.purchaseNote("broadsword"), "");
  assert.equal(catalog.item("item_broadsword"), "阔剑");
  assert.equal(catalog.asset("item", "broadsword"), "assets/catalog/item-broadsword.webp");
  assert.equal(legacy.item("broadsword"), "broadsword");
  assert.equal(legacy.asset("item", "item_broadsword"), "assets/item-broadsword.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
