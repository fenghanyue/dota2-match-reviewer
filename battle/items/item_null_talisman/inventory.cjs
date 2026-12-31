// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_null_talisman"));
  assert.equal(labels.itemChoice("item_null_talisman"), true);
  assert.equal(labels.equipmentPriority("null_talisman"), 2);
  assert.equal(labels.purchaseNote("null_talisman"), "");
  assert.equal(catalog.item("item_null_talisman"), "空灵挂件");
  assert.equal(catalog.asset("item", "null_talisman"), "assets/catalog/item-null_talisman.webp");
  assert.equal(legacy.item("null_talisman"), "null talisman");
  assert.equal(legacy.asset("item", "item_null_talisman"), "assets/item-null_talisman.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
