// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_pocket_roshan"));
  assert.equal(labels.itemChoice("item_pocket_roshan"), true);
  assert.equal(labels.equipmentPriority("pocket_roshan"), 2);
  assert.equal(labels.purchaseNote("pocket_roshan"), "");
  assert.equal(catalog.item("item_pocket_roshan"), "袖珍肉山");
  assert.equal(catalog.asset("item", "pocket_roshan"), "assets/catalog/item-pocket_roshan.webp");
  assert.equal(legacy.item("pocket_roshan"), "pocket roshan");
  assert.equal(legacy.asset("item", "item_pocket_roshan"), "assets/item-pocket_roshan.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
