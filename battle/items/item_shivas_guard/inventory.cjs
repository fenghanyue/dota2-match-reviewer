// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_shivas_guard"));
  assert.equal(labels.itemChoice("item_shivas_guard"), true);
  assert.equal(labels.equipmentPriority("shivas_guard"), 2);
  assert.equal(labels.purchaseNote("shivas_guard"), "");
  assert.equal(catalog.item("item_shivas_guard"), "希瓦的守护");
  assert.equal(catalog.asset("item", "shivas_guard"), "assets/catalog/item-shivas_guard.webp");
  assert.equal(legacy.item("shivas_guard"), "shivas guard");
  assert.equal(legacy.asset("item", "item_shivas_guard"), "assets/item-shivas_guard.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
