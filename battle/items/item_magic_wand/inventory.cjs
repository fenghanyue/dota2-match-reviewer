// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_magic_wand"));
  assert.equal(labels.itemChoice("item_magic_wand"), true);
  assert.equal(labels.equipmentPriority("magic_wand"), 2);
  assert.equal(labels.purchaseNote("magic_wand"), "");
  assert.equal(catalog.item("item_magic_wand"), "魔杖");
  assert.equal(catalog.asset("item", "magic_wand"), "assets/catalog/item-magic_wand.webp");
  assert.equal(legacy.item("magic_wand"), "魔棒");
  assert.equal(legacy.asset("item", "item_magic_wand"), "assets/item-magic_wand.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
