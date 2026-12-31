// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_butterfly"));
  assert.equal(labels.itemChoice("item_butterfly"), true);
  assert.equal(labels.equipmentPriority("butterfly"), 2);
  assert.equal(labels.purchaseNote("butterfly"), "");
  assert.equal(catalog.item("item_butterfly"), "蝴蝶");
  assert.equal(catalog.asset("item", "butterfly"), "assets/catalog/item-butterfly.webp");
  assert.equal(legacy.item("butterfly"), "butterfly");
  assert.equal(legacy.asset("item", "item_butterfly"), "assets/item-butterfly.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
