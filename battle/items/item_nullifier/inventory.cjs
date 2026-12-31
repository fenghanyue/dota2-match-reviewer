// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_nullifier"));
  assert.equal(labels.itemChoice("item_nullifier"), true);
  assert.equal(labels.equipmentPriority("nullifier"), 2);
  assert.equal(labels.purchaseNote("nullifier"), "");
  assert.equal(catalog.item("item_nullifier"), "否决坠饰");
  assert.equal(catalog.asset("item", "nullifier"), "assets/catalog/item-nullifier.webp");
  assert.equal(legacy.item("nullifier"), "nullifier");
  assert.equal(legacy.asset("item", "item_nullifier"), "assets/item-nullifier.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
