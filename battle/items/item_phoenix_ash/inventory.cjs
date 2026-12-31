// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_phoenix_ash"));
  assert.equal(labels.itemChoice("item_phoenix_ash"), true);
  assert.equal(labels.equipmentPriority("phoenix_ash"), 2);
  assert.equal(labels.purchaseNote("phoenix_ash"), "");
  assert.equal(catalog.item("item_phoenix_ash"), "凤凰余烬");
  assert.equal(catalog.asset("item", "phoenix_ash"), "assets/catalog/item-phoenix_ash.webp");
  assert.equal(legacy.item("phoenix_ash"), "phoenix ash");
  assert.equal(legacy.asset("item", "item_phoenix_ash"), "assets/item-phoenix_ash.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
