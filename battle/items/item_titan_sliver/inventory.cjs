// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_titan_sliver"));
  assert.equal(labels.itemChoice("item_titan_sliver"), true);
  assert.equal(labels.equipmentPriority("titan_sliver"), 2);
  assert.equal(labels.purchaseNote("titan_sliver"), "");
  assert.equal(catalog.item("item_titan_sliver"), "巨神残铁");
  assert.equal(catalog.asset("item", "titan_sliver"), "assets/catalog/item-titan_sliver.webp");
  assert.equal(legacy.item("titan_sliver"), "titan sliver");
  assert.equal(legacy.asset("item", "item_titan_sliver"), "assets/item-titan_sliver.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
