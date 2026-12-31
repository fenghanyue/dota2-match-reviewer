// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_pavise"));
  assert.equal(labels.itemChoice("item_pavise"), true);
  assert.equal(labels.equipmentPriority("pavise"), 2);
  assert.equal(labels.purchaseNote("pavise"), "");
  assert.equal(catalog.item("item_pavise"), "长盾");
  assert.equal(catalog.asset("item", "pavise"), "assets/catalog/item-pavise.webp");
  assert.equal(legacy.item("pavise"), "pavise");
  assert.equal(legacy.asset("item", "item_pavise"), "assets/item-pavise.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
