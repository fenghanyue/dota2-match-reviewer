// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_smoke_of_deceit"));
  assert.equal(labels.itemChoice("item_smoke_of_deceit"), true);
  assert.equal(labels.equipmentPriority("smoke_of_deceit"), 0);
  assert.equal(labels.purchaseNote("smoke_of_deceit"), "");
  assert.equal(catalog.item("item_smoke_of_deceit"), "诡计之雾");
  assert.equal(catalog.asset("item", "smoke_of_deceit"), "assets/catalog/item-smoke_of_deceit.webp");
  assert.equal(legacy.item("smoke_of_deceit"), "smoke of deceit");
  assert.equal(legacy.asset("item", "item_smoke_of_deceit"), "assets/item-smoke_of_deceit.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
