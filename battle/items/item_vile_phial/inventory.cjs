// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_vile_phial"));
  assert.equal(labels.itemChoice("item_vile_phial"), true);
  assert.equal(labels.equipmentPriority("vile_phial"), 2);
  assert.equal(labels.purchaseNote("vile_phial"), "");
  assert.equal(catalog.item("item_vile_phial"), "邪恶药瓶");
  assert.equal(catalog.asset("item", "vile_phial"), "assets/catalog/item-vile_phial.webp");
  assert.equal(legacy.item("vile_phial"), "vile phial");
  assert.equal(legacy.asset("item", "item_vile_phial"), "assets/item-vile_phial.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
