// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_quickening_charm"));
  assert.equal(labels.itemChoice("item_quickening_charm"), true);
  assert.equal(labels.equipmentPriority("quickening_charm"), 2);
  assert.equal(labels.purchaseNote("quickening_charm"), "");
  assert.equal(catalog.item("item_quickening_charm"), "加速护符");
  assert.equal(catalog.asset("item", "quickening_charm"), "assets/catalog/item-quickening_charm.webp");
  assert.equal(legacy.item("quickening_charm"), "quickening charm");
  assert.equal(legacy.asset("item", "item_quickening_charm"), "assets/item-quickening_charm.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
