// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_apex"));
  assert.equal(labels.itemChoice("item_apex"), true);
  assert.equal(labels.equipmentPriority("apex"), 2);
  assert.equal(labels.purchaseNote("apex"), "");
  assert.equal(catalog.item("item_apex"), "极");
  assert.equal(catalog.asset("item", "apex"), "assets/catalog/item-apex.webp");
  assert.equal(legacy.item("apex"), "apex");
  assert.equal(legacy.asset("item", "item_apex"), "assets/item-apex.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
