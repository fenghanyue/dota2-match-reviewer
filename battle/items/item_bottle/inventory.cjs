// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_bottle"));
  assert.equal(labels.itemChoice("item_bottle"), true);
  assert.equal(labels.equipmentPriority("bottle"), 2);
  assert.equal(labels.purchaseNote("bottle"), "");
  assert.equal(catalog.item("item_bottle"), "魔瓶");
  assert.equal(catalog.asset("item", "bottle"), "assets/catalog/item-bottle.webp");
  assert.equal(legacy.item("bottle"), "魔瓶");
  assert.equal(legacy.asset("item", "item_bottle"), "assets/item-bottle.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
