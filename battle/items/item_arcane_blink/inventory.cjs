// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_arcane_blink"));
  assert.equal(labels.itemChoice("item_arcane_blink"), true);
  assert.equal(labels.equipmentPriority("arcane_blink"), 2);
  assert.equal(labels.purchaseNote("arcane_blink"), "");
  assert.equal(catalog.item("item_arcane_blink"), "秘奥闪光");
  assert.equal(catalog.asset("item", "arcane_blink"), "assets/catalog/item-arcane_blink.webp");
  assert.equal(legacy.item("arcane_blink"), "arcane blink");
  assert.equal(legacy.asset("item", "item_arcane_blink"), "assets/item-arcane_blink.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
