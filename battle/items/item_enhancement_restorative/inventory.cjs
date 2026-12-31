// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_restorative"));
  assert.equal(labels.itemChoice("item_enhancement_restorative"), true);
  assert.equal(labels.equipmentPriority("enhancement_restorative"), 2);
  assert.equal(labels.purchaseNote("enhancement_restorative"), "");
  assert.equal(catalog.item("item_enhancement_restorative"), "滋补");
  assert.equal(catalog.asset("item", "enhancement_restorative"), "assets/catalog/item-enhancement_restorative.webp");
  assert.equal(legacy.item("enhancement_restorative"), "enhancement restorative");
  assert.equal(legacy.asset("item", "item_enhancement_restorative"), "assets/item-enhancement_restorative.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
