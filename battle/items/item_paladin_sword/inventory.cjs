// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_paladin_sword"));
  assert.equal(labels.itemChoice("item_paladin_sword"), true);
  assert.equal(labels.equipmentPriority("paladin_sword"), 2);
  assert.equal(labels.purchaseNote("paladin_sword"), "");
  assert.equal(catalog.item("item_paladin_sword"), "骑士剑");
  assert.equal(catalog.asset("item", "paladin_sword"), "assets/catalog/item-paladin_sword.webp");
  assert.equal(legacy.item("paladin_sword"), "paladin sword");
  assert.equal(legacy.asset("item", "item_paladin_sword"), "assets/item-paladin_sword.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
