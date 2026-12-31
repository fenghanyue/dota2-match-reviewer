// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_holy_locket"));
  assert.equal(labels.itemChoice("item_holy_locket"), true);
  assert.equal(labels.equipmentPriority("holy_locket"), 2);
  assert.equal(labels.purchaseNote("holy_locket"), "");
  assert.equal(catalog.item("item_holy_locket"), "圣洁吊坠");
  assert.equal(catalog.asset("item", "holy_locket"), "assets/catalog/item-holy_locket.webp");
  assert.equal(legacy.item("holy_locket"), "holy locket");
  assert.equal(legacy.asset("item", "item_holy_locket"), "assets/item-holy_locket.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
