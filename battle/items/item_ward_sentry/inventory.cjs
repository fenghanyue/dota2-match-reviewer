// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ward_sentry"));
  assert.equal(labels.itemChoice("item_ward_sentry"), true);
  assert.equal(labels.equipmentPriority("ward_sentry"), 0);
  assert.equal(labels.purchaseNote("ward_sentry"), "");
  assert.equal(catalog.item("item_ward_sentry"), "岗哨守卫");
  assert.equal(catalog.asset("item", "ward_sentry"), "assets/catalog/item-ward_sentry.webp");
  assert.equal(legacy.item("ward_sentry"), "ward sentry");
  assert.equal(legacy.asset("item", "item_ward_sentry"), "assets/item-ward_sentry.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
