// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enchanters_bauble"));
  assert.equal(labels.itemChoice("item_enchanters_bauble"), true);
  assert.equal(labels.equipmentPriority("enchanters_bauble"), 2);
  assert.equal(labels.purchaseNote("enchanters_bauble"), "");
  assert.equal(catalog.item("item_enchanters_bauble"), "附魔师之椟");
  assert.equal(catalog.asset("item", "enchanters_bauble"), "assets/catalog/item-enchanters_bauble.webp");
  assert.equal(legacy.item("enchanters_bauble"), "enchanters bauble");
  assert.equal(legacy.asset("item", "item_enchanters_bauble"), "assets/item-enchanters_bauble.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
