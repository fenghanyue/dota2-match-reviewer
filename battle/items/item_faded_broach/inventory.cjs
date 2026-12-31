// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_faded_broach"));
  assert.equal(labels.itemChoice("item_faded_broach"), true);
  assert.equal(labels.equipmentPriority("faded_broach"), 2);
  assert.equal(labels.purchaseNote("faded_broach"), "");
  assert.equal(catalog.item("item_faded_broach"), "暗淡胸针");
  assert.equal(catalog.asset("item", "faded_broach"), "assets/catalog/item-faded_broach.webp");
  assert.equal(legacy.item("faded_broach"), "faded broach");
  assert.equal(legacy.asset("item", "item_faded_broach"), "assets/item-faded_broach.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
