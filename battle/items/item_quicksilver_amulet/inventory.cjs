// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_quicksilver_amulet"));
  assert.equal(labels.itemChoice("item_quicksilver_amulet"), true);
  assert.equal(labels.equipmentPriority("quicksilver_amulet"), 2);
  assert.equal(labels.purchaseNote("quicksilver_amulet"), "");
  assert.equal(catalog.item("item_quicksilver_amulet"), "银闪护符");
  assert.equal(catalog.asset("item", "quicksilver_amulet"), "assets/catalog/item-quicksilver_amulet.webp");
  assert.equal(legacy.item("quicksilver_amulet"), "quicksilver amulet");
  assert.equal(legacy.asset("item", "item_quicksilver_amulet"), "assets/item-quicksilver_amulet.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
