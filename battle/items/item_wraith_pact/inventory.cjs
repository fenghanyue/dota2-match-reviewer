// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_wraith_pact"));
  assert.equal(labels.itemChoice("item_wraith_pact"), true);
  assert.equal(labels.equipmentPriority("wraith_pact"), 2);
  assert.equal(labels.purchaseNote("wraith_pact"), "");
  assert.equal(catalog.item("item_wraith_pact"), "怨灵之契");
  assert.equal(catalog.asset("item", "wraith_pact"), "assets/catalog/item-wraith_pact.webp");
  assert.equal(legacy.item("wraith_pact"), "wraith pact");
  assert.equal(legacy.asset("item", "item_wraith_pact"), "assets/item-wraith_pact.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
