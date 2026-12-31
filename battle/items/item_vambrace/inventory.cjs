// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_vambrace"));
  assert.equal(labels.itemChoice("item_vambrace"), true);
  assert.equal(labels.equipmentPriority("vambrace"), 2);
  assert.equal(labels.purchaseNote("vambrace"), "");
  assert.equal(catalog.item("item_vambrace"), "臂甲");
  assert.equal(catalog.asset("item", "vambrace"), "assets/catalog/item-vambrace.webp");
  assert.equal(legacy.item("vambrace"), "vambrace");
  assert.equal(legacy.asset("item", "item_vambrace"), "assets/item-vambrace.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
