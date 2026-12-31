// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_nimble"));
  assert.equal(labels.itemChoice("item_enhancement_nimble"), true);
  assert.equal(labels.equipmentPriority("enhancement_nimble"), 2);
  assert.equal(labels.purchaseNote("enhancement_nimble"), "");
  assert.equal(catalog.item("item_enhancement_nimble"), "轻快");
  assert.equal(catalog.asset("item", "enhancement_nimble"), "assets/catalog/item-enhancement_nimble.webp");
  assert.equal(legacy.item("enhancement_nimble"), "enhancement nimble");
  assert.equal(legacy.asset("item", "item_enhancement_nimble"), "assets/item-enhancement_nimble.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
