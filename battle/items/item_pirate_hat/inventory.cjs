// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_pirate_hat"));
  assert.equal(labels.itemChoice("item_pirate_hat"), true);
  assert.equal(labels.equipmentPriority("pirate_hat"), 2);
  assert.equal(labels.purchaseNote("pirate_hat"), "");
  assert.equal(catalog.item("item_pirate_hat"), "海盗帽");
  assert.equal(catalog.asset("item", "pirate_hat"), "assets/catalog/item-pirate_hat.webp");
  assert.equal(legacy.item("pirate_hat"), "pirate hat");
  assert.equal(legacy.asset("item", "item_pirate_hat"), "assets/item-pirate_hat.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
