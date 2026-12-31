// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_misericorde"));
  assert.equal(labels.itemChoice("item_misericorde"), true);
  assert.equal(labels.equipmentPriority("misericorde"), 2);
  assert.equal(labels.purchaseNote("misericorde"), "");
  assert.equal(catalog.item("item_misericorde"), "飞贼之刃");
  assert.equal(catalog.asset("item", "misericorde"), "assets/catalog/item-misericorde.webp");
  assert.equal(legacy.item("misericorde"), "misericorde");
  assert.equal(legacy.asset("item", "item_misericorde"), "assets/item-misericorde.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
