// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_stonefeather_satchel"));
  assert.equal(labels.itemChoice("item_stonefeather_satchel"), true);
  assert.equal(labels.equipmentPriority("stonefeather_satchel"), 2);
  assert.equal(labels.purchaseNote("stonefeather_satchel"), "");
  assert.equal(catalog.item("item_stonefeather_satchel"), "石羽小包");
  assert.equal(catalog.asset("item", "stonefeather_satchel"), "assets/catalog/item-stonefeather_satchel.webp");
  assert.equal(legacy.item("stonefeather_satchel"), "stonefeather satchel");
  assert.equal(legacy.asset("item", "item_stonefeather_satchel"), "assets/item-stonefeather_satchel.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
