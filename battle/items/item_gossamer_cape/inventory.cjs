// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_gossamer_cape"));
  assert.equal(labels.itemChoice("item_gossamer_cape"), true);
  assert.equal(labels.equipmentPriority("gossamer_cape"), 2);
  assert.equal(labels.purchaseNote("gossamer_cape"), "");
  assert.equal(catalog.item("item_gossamer_cape"), "蛛丝斗篷");
  assert.equal(catalog.asset("item", "gossamer_cape"), "assets/catalog/item-gossamer_cape.webp");
  assert.equal(legacy.item("gossamer_cape"), "gossamer cape");
  assert.equal(legacy.asset("item", "item_gossamer_cape"), "assets/item-gossamer_cape.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
