// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_balmhook"));
  assert.equal(labels.itemChoice("item_balmhook"), true);
  assert.equal(labels.equipmentPriority("balmhook"), 2);
  assert.equal(labels.purchaseNote("balmhook"), "");
  assert.equal(catalog.item("item_balmhook"), "镇痛之钩");
  assert.equal(catalog.asset("item", "balmhook"), "assets/catalog/item-balmhook.webp");
  assert.equal(legacy.item("balmhook"), "balmhook");
  assert.equal(legacy.asset("item", "item_balmhook"), "assets/item-balmhook.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
