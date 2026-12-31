// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_satanic"));
  assert.equal(labels.itemChoice("item_satanic"), true);
  assert.equal(labels.equipmentPriority("satanic"), 2);
  assert.equal(labels.purchaseNote("satanic"), "");
  assert.equal(catalog.item("item_satanic"), "撒旦之邪力");
  assert.equal(catalog.asset("item", "satanic"), "assets/catalog/item-satanic.webp");
  assert.equal(legacy.item("satanic"), "satanic");
  assert.equal(legacy.asset("item", "item_satanic"), "assets/item-satanic.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
