// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_trident"));
  assert.equal(labels.itemChoice("item_trident"), true);
  assert.equal(labels.equipmentPriority("trident"), 2);
  assert.equal(labels.purchaseNote("trident"), "");
  assert.equal(catalog.item("item_trident"), "三元重戟");
  assert.equal(catalog.asset("item", "trident"), "assets/catalog/item-trident.webp");
  assert.equal(legacy.item("trident"), "trident");
  assert.equal(legacy.asset("item", "item_trident"), "assets/item-trident.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
