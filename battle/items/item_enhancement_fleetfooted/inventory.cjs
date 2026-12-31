// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_fleetfooted"));
  assert.equal(labels.itemChoice("item_enhancement_fleetfooted"), true);
  assert.equal(labels.equipmentPriority("enhancement_fleetfooted"), 2);
  assert.equal(labels.purchaseNote("enhancement_fleetfooted"), "");
  assert.equal(catalog.item("item_enhancement_fleetfooted"), "捷足");
  assert.equal(catalog.asset("item", "enhancement_fleetfooted"), "assets/catalog/item-enhancement_fleetfooted.webp");
  assert.equal(legacy.item("enhancement_fleetfooted"), "enhancement fleetfooted");
  assert.equal(legacy.asset("item", "item_enhancement_fleetfooted"), "assets/item-enhancement_fleetfooted.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
