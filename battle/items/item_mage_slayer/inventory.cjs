// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_mage_slayer"));
  assert.equal(labels.itemChoice("item_mage_slayer"), true);
  assert.equal(labels.equipmentPriority("mage_slayer"), 2);
  assert.equal(labels.purchaseNote("mage_slayer"), "");
  assert.equal(catalog.item("item_mage_slayer"), "法师克星");
  assert.equal(catalog.asset("item", "mage_slayer"), "assets/catalog/item-mage_slayer.webp");
  assert.equal(legacy.item("mage_slayer"), "mage slayer");
  assert.equal(legacy.asset("item", "item_mage_slayer"), "assets/item-mage_slayer.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
