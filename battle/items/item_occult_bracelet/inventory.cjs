// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_occult_bracelet"));
  assert.equal(labels.itemChoice("item_occult_bracelet"), true);
  assert.equal(labels.equipmentPriority("occult_bracelet"), 2);
  assert.equal(labels.purchaseNote("occult_bracelet"), "");
  assert.equal(catalog.item("item_occult_bracelet"), "玄奥手镯");
  assert.equal(catalog.asset("item", "occult_bracelet"), "assets/catalog/item-occult_bracelet.webp");
  assert.equal(legacy.item("occult_bracelet"), "occult bracelet");
  assert.equal(legacy.asset("item", "item_occult_bracelet"), "assets/item-occult_bracelet.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
