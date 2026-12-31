// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_armlet"));
  assert.equal(labels.itemChoice("item_armlet"), true);
  assert.equal(labels.equipmentPriority("armlet"), 2);
  assert.equal(labels.purchaseNote("armlet"), "");
  assert.equal(catalog.item("item_armlet"), "莫尔迪基安的臂章");
  assert.equal(catalog.asset("item", "armlet"), "assets/catalog/item-armlet.webp");
  assert.equal(legacy.item("armlet"), "armlet");
  assert.equal(legacy.asset("item", "item_armlet"), "assets/item-armlet.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
