// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_fusion_rune"));
  assert.equal(labels.itemChoice("item_fusion_rune"), true);
  assert.equal(labels.equipmentPriority("fusion_rune"), 2);
  assert.equal(labels.purchaseNote("fusion_rune"), "");
  assert.equal(catalog.item("item_fusion_rune"), "聚合神符");
  assert.equal(catalog.asset("item", "fusion_rune"), "assets/catalog/item-fusion_rune.webp");
  assert.equal(legacy.item("fusion_rune"), "fusion rune");
  assert.equal(legacy.asset("item", "item_fusion_rune"), "assets/item-fusion_rune.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
