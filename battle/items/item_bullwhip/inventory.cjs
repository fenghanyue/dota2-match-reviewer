// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_bullwhip"));
  assert.equal(labels.itemChoice("item_bullwhip"), true);
  assert.equal(labels.equipmentPriority("bullwhip"), 2);
  assert.equal(labels.purchaseNote("bullwhip"), "");
  assert.equal(catalog.item("item_bullwhip"), "凌厉长鞭");
  assert.equal(catalog.asset("item", "bullwhip"), "assets/catalog/item-bullwhip.webp");
  assert.equal(legacy.item("bullwhip"), "bullwhip");
  assert.equal(legacy.asset("item", "item_bullwhip"), "assets/item-bullwhip.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
