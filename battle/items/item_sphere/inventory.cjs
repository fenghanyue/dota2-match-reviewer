// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_sphere"));
  assert.equal(labels.itemChoice("item_sphere"), true);
  assert.equal(labels.equipmentPriority("sphere"), 2);
  assert.equal(labels.purchaseNote("sphere"), "");
  assert.equal(catalog.item("item_sphere"), "林肯法球");
  assert.equal(catalog.asset("item", "sphere"), "assets/catalog/item-sphere.webp");
  assert.equal(legacy.item("sphere"), "sphere");
  assert.equal(legacy.asset("item", "item_sphere"), "assets/item-sphere.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
