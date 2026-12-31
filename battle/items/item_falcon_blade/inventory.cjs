// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_falcon_blade"));
  assert.equal(labels.itemChoice("item_falcon_blade"), true);
  assert.equal(labels.equipmentPriority("falcon_blade"), 2);
  assert.equal(labels.purchaseNote("falcon_blade"), "");
  assert.equal(catalog.item("item_falcon_blade"), "猎鹰战刃");
  assert.equal(catalog.asset("item", "falcon_blade"), "assets/catalog/item-falcon_blade.webp");
  assert.equal(legacy.item("falcon_blade"), "falcon blade");
  assert.equal(legacy.asset("item", "item_falcon_blade"), "assets/item-falcon_blade.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
