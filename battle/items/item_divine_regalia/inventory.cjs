// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_divine_regalia"));
  assert.equal(labels.itemChoice("item_divine_regalia"), true);
  assert.equal(labels.equipmentPriority("divine_regalia"), 2);
  assert.equal(labels.purchaseNote("divine_regalia"), "");
  assert.equal(catalog.item("item_divine_regalia"), "天赐华冠");
  assert.equal(catalog.asset("item", "divine_regalia"), "assets/catalog/item-divine_regalia.webp");
  assert.equal(legacy.item("divine_regalia"), "divine regalia");
  assert.equal(legacy.asset("item", "item_divine_regalia"), "assets/item-divine_regalia.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
