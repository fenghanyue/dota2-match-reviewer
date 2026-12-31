// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_tier3_token"));
  assert.equal(labels.itemChoice("item_tier3_token"), true);
  assert.equal(labels.equipmentPriority("tier3_token"), 2);
  assert.equal(labels.purchaseNote("tier3_token"), "");
  assert.equal(catalog.item("item_tier3_token"), "第3级代币");
  assert.equal(catalog.asset("item", "tier3_token"), "assets/catalog/item-tier3_token.webp");
  assert.equal(legacy.item("tier3_token"), "tier3 token");
  assert.equal(legacy.asset("item", "item_tier3_token"), "assets/item-tier3_token.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
