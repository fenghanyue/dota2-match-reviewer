// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_witless_shako"));
  assert.equal(labels.itemChoice("item_witless_shako"), true);
  assert.equal(labels.equipmentPriority("witless_shako"), 2);
  assert.equal(labels.purchaseNote("witless_shako"), "");
  assert.equal(catalog.item("item_witless_shako"), "无知小帽");
  assert.equal(catalog.asset("item", "witless_shako"), "assets/catalog/item-witless_shako.webp");
  assert.equal(legacy.item("witless_shako"), "witless shako");
  assert.equal(legacy.asset("item", "item_witless_shako"), "assets/item-witless_shako.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
