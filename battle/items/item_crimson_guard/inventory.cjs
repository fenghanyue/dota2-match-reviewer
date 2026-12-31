// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_crimson_guard"));
  assert.equal(labels.itemChoice("item_crimson_guard"), true);
  assert.equal(labels.equipmentPriority("crimson_guard"), 2);
  assert.equal(labels.purchaseNote("crimson_guard"), "");
  assert.equal(catalog.item("item_crimson_guard"), "赤红甲");
  assert.equal(catalog.asset("item", "crimson_guard"), "assets/catalog/item-crimson_guard.webp");
  assert.equal(legacy.item("crimson_guard"), "crimson guard");
  assert.equal(legacy.asset("item", "item_crimson_guard"), "assets/item-crimson_guard.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
