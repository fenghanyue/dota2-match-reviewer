// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_rippers_lash"));
  assert.equal(labels.itemChoice("item_rippers_lash"), true);
  assert.equal(labels.equipmentPriority("rippers_lash"), 2);
  assert.equal(labels.purchaseNote("rippers_lash"), "");
  assert.equal(catalog.item("item_rippers_lash"), "撕裂之鞭");
  assert.equal(catalog.asset("item", "rippers_lash"), "assets/catalog/item-rippers_lash.webp");
  assert.equal(legacy.item("rippers_lash"), "rippers lash");
  assert.equal(legacy.asset("item", "item_rippers_lash"), "assets/item-rippers_lash.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
