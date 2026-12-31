// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_rapier"));
  assert.equal(labels.itemChoice("item_rapier"), true);
  assert.equal(labels.equipmentPriority("rapier"), 2);
  assert.equal(labels.purchaseNote("rapier"), "");
  assert.equal(catalog.item("item_rapier"), "圣剑");
  assert.equal(catalog.asset("item", "rapier"), "assets/catalog/item-rapier.webp");
  assert.equal(legacy.item("rapier"), "rapier");
  assert.equal(legacy.asset("item", "item_rapier"), "assets/item-rapier.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
