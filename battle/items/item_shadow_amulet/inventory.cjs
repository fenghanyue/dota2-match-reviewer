// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_shadow_amulet"));
  assert.equal(labels.itemChoice("item_shadow_amulet"), true);
  assert.equal(labels.equipmentPriority("shadow_amulet"), 2);
  assert.equal(labels.purchaseNote("shadow_amulet"), "");
  assert.equal(catalog.item("item_shadow_amulet"), "暗影护符");
  assert.equal(catalog.asset("item", "shadow_amulet"), "assets/catalog/item-shadow_amulet.webp");
  assert.equal(legacy.item("shadow_amulet"), "shadow amulet");
  assert.equal(legacy.asset("item", "item_shadow_amulet"), "assets/item-shadow_amulet.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
