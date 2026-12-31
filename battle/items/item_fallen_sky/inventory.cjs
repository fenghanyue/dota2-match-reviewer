// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_fallen_sky"));
  assert.equal(labels.itemChoice("item_fallen_sky"), true);
  assert.equal(labels.equipmentPriority("fallen_sky"), 2);
  assert.equal(labels.purchaseNote("fallen_sky"), "");
  assert.equal(catalog.item("item_fallen_sky"), "天崩");
  assert.equal(catalog.asset("item", "fallen_sky"), "assets/catalog/item-fallen_sky.webp");
  assert.equal(legacy.item("fallen_sky"), "fallen sky");
  assert.equal(legacy.asset("item", "item_fallen_sky"), "assets/item-fallen_sky.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
