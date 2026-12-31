// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_tranquil_boots"));
  assert.equal(labels.itemChoice("item_tranquil_boots"), true);
  assert.equal(labels.equipmentPriority("tranquil_boots"), 2);
  assert.equal(labels.purchaseNote("tranquil_boots"), "");
  assert.equal(catalog.item("item_tranquil_boots"), "静谧之鞋");
  assert.equal(catalog.asset("item", "tranquil_boots"), "assets/catalog/item-tranquil_boots.webp");
  assert.equal(legacy.item("tranquil_boots"), "tranquil boots");
  assert.equal(legacy.asset("item", "item_tranquil_boots"), "assets/item-tranquil_boots.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
