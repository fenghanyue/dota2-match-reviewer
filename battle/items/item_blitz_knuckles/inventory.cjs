// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_blitz_knuckles"));
  assert.equal(labels.itemChoice("item_blitz_knuckles"), true);
  assert.equal(labels.equipmentPriority("blitz_knuckles"), 1);
  assert.equal(labels.purchaseNote("blitz_knuckles"), "");
  assert.equal(catalog.item("item_blitz_knuckles"), "闪电指套");
  assert.equal(catalog.asset("item", "blitz_knuckles"), "assets/catalog/item-blitz_knuckles.webp");
  assert.equal(legacy.item("blitz_knuckles"), "blitz knuckles");
  assert.equal(legacy.asset("item", "item_blitz_knuckles"), "assets/item-blitz_knuckles.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
