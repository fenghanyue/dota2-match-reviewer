// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_mjollnir"));
  assert.equal(labels.itemChoice("item_mjollnir"), true);
  assert.equal(labels.equipmentPriority("mjollnir"), 2);
  assert.equal(labels.purchaseNote("mjollnir"), "");
  assert.equal(catalog.item("item_mjollnir"), "雷神之锤");
  assert.equal(catalog.asset("item", "mjollnir"), "assets/catalog/item-mjollnir.webp");
  assert.equal(legacy.item("mjollnir"), "mjollnir");
  assert.equal(legacy.asset("item", "item_mjollnir"), "assets/item-mjollnir.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
