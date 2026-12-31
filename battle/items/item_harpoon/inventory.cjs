// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_harpoon"));
  assert.equal(labels.itemChoice("item_harpoon"), true);
  assert.equal(labels.equipmentPriority("harpoon"), 2);
  assert.equal(labels.purchaseNote("harpoon"), "");
  assert.equal(catalog.item("item_harpoon"), "鱼叉");
  assert.equal(catalog.asset("item", "harpoon"), "assets/catalog/item-harpoon.webp");
  assert.equal(legacy.item("harpoon"), "harpoon");
  assert.equal(legacy.asset("item", "item_harpoon"), "assets/item-harpoon.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
