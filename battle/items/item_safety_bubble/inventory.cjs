// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_safety_bubble"));
  assert.equal(labels.itemChoice("item_safety_bubble"), true);
  assert.equal(labels.equipmentPriority("safety_bubble"), 2);
  assert.equal(labels.purchaseNote("safety_bubble"), "");
  assert.equal(catalog.item("item_safety_bubble"), "安全泡泡");
  assert.equal(catalog.asset("item", "safety_bubble"), "assets/catalog/item-safety_bubble.webp");
  assert.equal(legacy.item("safety_bubble"), "safety bubble");
  assert.equal(legacy.asset("item", "item_safety_bubble"), "assets/item-safety_bubble.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
