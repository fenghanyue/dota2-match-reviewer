// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_tier5_token"));
  assert.equal(labels.itemChoice("item_tier5_token"), true);
  assert.equal(labels.equipmentPriority("tier5_token"), 2);
  assert.equal(labels.purchaseNote("tier5_token"), "");
  assert.equal(catalog.item("item_tier5_token"), "第5级代币");
  assert.equal(catalog.asset("item", "tier5_token"), "assets/catalog/item-tier5_token.webp");
  assert.equal(legacy.item("tier5_token"), "tier5 token");
  assert.equal(legacy.asset("item", "item_tier5_token"), "assets/item-tier5_token.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
