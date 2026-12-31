// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_gale_guard"));
  assert.equal(labels.itemChoice("item_gale_guard"), true);
  assert.equal(labels.equipmentPriority("gale_guard"), 2);
  assert.equal(labels.purchaseNote("gale_guard"), "");
  assert.equal(catalog.item("item_gale_guard"), "烈风护体");
  assert.equal(catalog.asset("item", "gale_guard"), "assets/catalog/item-gale_guard.webp");
  assert.equal(legacy.item("gale_guard"), "gale guard");
  assert.equal(legacy.asset("item", "item_gale_guard"), "assets/item-gale_guard.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
