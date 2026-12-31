// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_arcane_boots"));
  assert.equal(labels.itemChoice("item_arcane_boots"), true);
  assert.equal(labels.equipmentPriority("arcane_boots"), 2);
  assert.equal(labels.purchaseNote("arcane_boots"), "");
  assert.equal(catalog.item("item_arcane_boots"), "奥术鞋");
  assert.equal(catalog.asset("item", "arcane_boots"), "assets/catalog/item-arcane_boots.webp");
  assert.equal(legacy.item("arcane_boots"), "arcane boots");
  assert.equal(legacy.asset("item", "item_arcane_boots"), "assets/item-arcane_boots.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
