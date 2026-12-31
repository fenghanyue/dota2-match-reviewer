// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_quarterstaff"));
  assert.equal(labels.itemChoice("item_quarterstaff"), true);
  assert.equal(labels.equipmentPriority("quarterstaff"), 1);
  assert.equal(labels.purchaseNote("quarterstaff"), "");
  assert.equal(catalog.item("item_quarterstaff"), "短棍");
  assert.equal(catalog.asset("item", "quarterstaff"), "assets/catalog/item-quarterstaff.webp");
  assert.equal(legacy.item("quarterstaff"), "quarterstaff");
  assert.equal(legacy.asset("item", "item_quarterstaff"), "assets/item-quarterstaff.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
