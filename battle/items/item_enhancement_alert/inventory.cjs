// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_alert"));
  assert.equal(labels.itemChoice("item_enhancement_alert"), true);
  assert.equal(labels.equipmentPriority("enhancement_alert"), 2);
  assert.equal(labels.purchaseNote("enhancement_alert"), "");
  assert.equal(catalog.item("item_enhancement_alert"), "警觉");
  assert.equal(catalog.asset("item", "enhancement_alert"), "assets/catalog/item-enhancement_alert.webp");
  assert.equal(legacy.item("enhancement_alert"), "enhancement alert");
  assert.equal(legacy.asset("item", "item_enhancement_alert"), "assets/item-enhancement_alert.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
