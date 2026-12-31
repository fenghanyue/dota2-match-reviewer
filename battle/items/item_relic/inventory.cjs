// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_relic"));
  assert.equal(labels.itemChoice("item_relic"), true);
  assert.equal(labels.equipmentPriority("relic"), 2);
  assert.equal(labels.purchaseNote("relic"), "");
  assert.equal(catalog.item("item_relic"), "圣者遗物");
  assert.equal(catalog.asset("item", "relic"), "assets/catalog/item-relic.webp");
  assert.equal(legacy.item("relic"), "relic");
  assert.equal(legacy.asset("item", "item_relic"), "assets/item-relic.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
