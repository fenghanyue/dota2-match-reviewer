// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_tidehunter_fish"));
  assert.equal(labels.itemChoice("item_tidehunter_fish"), true);
  assert.equal(labels.equipmentPriority("tidehunter_fish"), 2);
  assert.equal(labels.purchaseNote("tidehunter_fish"), "");
  assert.equal(catalog.item("item_tidehunter_fish"), "利维坦的鱼");
  assert.equal(catalog.asset("item", "tidehunter_fish"), "assets/catalog/item-tidehunter_fish.webp");
  assert.equal(legacy.item("tidehunter_fish"), "tidehunter fish");
  assert.equal(legacy.asset("item", "item_tidehunter_fish"), "assets/item-tidehunter_fish.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
