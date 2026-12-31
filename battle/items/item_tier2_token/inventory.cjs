// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_tier2_token"));
  assert.equal(labels.itemChoice("item_tier2_token"), true);
  assert.equal(labels.equipmentPriority("tier2_token"), 2);
  assert.equal(labels.purchaseNote("tier2_token"), "");
  assert.equal(catalog.item("item_tier2_token"), "第2级代币");
  assert.equal(catalog.asset("item", "tier2_token"), "assets/catalog/item-tier2_token.webp");
  assert.equal(legacy.item("tier2_token"), "tier2 token");
  assert.equal(legacy.asset("item", "item_tier2_token"), "assets/item-tier2_token.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
