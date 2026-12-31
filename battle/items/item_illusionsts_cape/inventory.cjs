// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_illusionsts_cape"));
  assert.equal(labels.itemChoice("item_illusionsts_cape"), true);
  assert.equal(labels.equipmentPriority("illusionsts_cape"), 2);
  assert.equal(labels.purchaseNote("illusionsts_cape"), "");
  assert.equal(catalog.item("item_illusionsts_cape"), "幻术师披风");
  assert.equal(catalog.asset("item", "illusionsts_cape"), "assets/catalog/item-illusionsts_cape.webp");
  assert.equal(legacy.item("illusionsts_cape"), "illusionsts cape");
  assert.equal(legacy.asset("item", "item_illusionsts_cape"), "assets/item-illusionsts_cape.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
