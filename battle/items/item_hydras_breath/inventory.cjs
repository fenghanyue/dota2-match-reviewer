// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_hydras_breath"));
  assert.equal(labels.itemChoice("item_hydras_breath"), true);
  assert.equal(labels.equipmentPriority("hydras_breath"), 2);
  assert.equal(labels.purchaseNote("hydras_breath"), "");
  assert.equal(catalog.item("item_hydras_breath"), "怪蛇之息");
  assert.equal(catalog.asset("item", "hydras_breath"), "assets/catalog/item-hydras_breath.webp");
  assert.equal(legacy.item("hydras_breath"), "hydras breath");
  assert.equal(legacy.asset("item", "item_hydras_breath"), "assets/item-hydras_breath.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
