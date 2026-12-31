// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_tier1_token"));
  assert.equal(labels.itemChoice("item_tier1_token"), true);
  assert.equal(labels.equipmentPriority("tier1_token"), 2);
  assert.equal(labels.purchaseNote("tier1_token"), "");
  assert.equal(catalog.item("item_tier1_token"), "第1级代币");
  assert.equal(catalog.asset("item", "tier1_token"), "assets/catalog/item-tier1_token.webp");
  assert.equal(legacy.item("tier1_token"), "tier1 token");
  assert.equal(legacy.asset("item", "item_tier1_token"), "assets/item-tier1_token.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
