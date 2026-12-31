// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_mind_breaker"));
  assert.equal(labels.itemChoice("item_mind_breaker"), true);
  assert.equal(labels.equipmentPriority("mind_breaker"), 2);
  assert.equal(labels.purchaseNote("mind_breaker"), "");
  assert.equal(catalog.item("item_mind_breaker"), "智灭");
  assert.equal(catalog.asset("item", "mind_breaker"), "assets/catalog/item-mind_breaker.webp");
  assert.equal(legacy.item("mind_breaker"), "mind breaker");
  assert.equal(legacy.asset("item", "item_mind_breaker"), "assets/item-mind_breaker.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
