// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_panic_button"));
  assert.equal(labels.itemChoice("item_panic_button"), true);
  assert.equal(labels.equipmentPriority("panic_button"), 2);
  assert.equal(labels.purchaseNote("panic_button"), "");
  assert.equal(catalog.item("item_panic_button"), "神妙明灯");
  assert.equal(catalog.asset("item", "panic_button"), "assets/catalog/item-panic_button.webp");
  assert.equal(legacy.item("panic_button"), "panic button");
  assert.equal(legacy.asset("item", "item_panic_button"), "assets/item-panic_button.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
