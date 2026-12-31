// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_phase_boots"));
  assert.equal(labels.itemChoice("item_phase_boots"), true);
  assert.equal(labels.equipmentPriority("phase_boots"), 2);
  assert.equal(labels.purchaseNote("phase_boots"), "");
  assert.equal(catalog.item("item_phase_boots"), "相位鞋");
  assert.equal(catalog.asset("item", "phase_boots"), "assets/catalog/item-phase_boots.webp");
  assert.equal(legacy.item("phase_boots"), "phase boots");
  assert.equal(legacy.asset("item", "item_phase_boots"), "assets/item-phase_boots.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
