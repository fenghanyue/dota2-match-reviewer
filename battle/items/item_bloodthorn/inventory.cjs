// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_bloodthorn"));
  assert.equal(labels.itemChoice("item_bloodthorn"), true);
  assert.equal(labels.equipmentPriority("bloodthorn"), 2);
  assert.equal(labels.purchaseNote("bloodthorn"), "");
  assert.equal(catalog.item("item_bloodthorn"), "血棘");
  assert.equal(catalog.asset("item", "bloodthorn"), "assets/catalog/item-bloodthorn.webp");
  assert.equal(legacy.item("bloodthorn"), "bloodthorn");
  assert.equal(legacy.asset("item", "item_bloodthorn"), "assets/item-bloodthorn.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
