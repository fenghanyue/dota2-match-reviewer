// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_basher"));
  assert.equal(labels.itemChoice("item_basher"), true);
  assert.equal(labels.equipmentPriority("basher"), 2);
  assert.equal(labels.purchaseNote("basher"), "");
  assert.equal(catalog.item("item_basher"), "碎颅锤");
  assert.equal(catalog.asset("item", "basher"), "assets/catalog/item-basher.webp");
  assert.equal(legacy.item("basher"), "basher");
  assert.equal(legacy.asset("item", "item_basher"), "assets/item-basher.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
