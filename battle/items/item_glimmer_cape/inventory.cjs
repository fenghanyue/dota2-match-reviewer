// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_glimmer_cape"));
  assert.equal(labels.itemChoice("item_glimmer_cape"), true);
  assert.equal(labels.equipmentPriority("glimmer_cape"), 2);
  assert.equal(labels.purchaseNote("glimmer_cape"), "");
  assert.equal(catalog.item("item_glimmer_cape"), "微光披风");
  assert.equal(catalog.asset("item", "glimmer_cape"), "assets/catalog/item-glimmer_cape.webp");
  assert.equal(legacy.item("glimmer_cape"), "glimmer cape");
  assert.equal(legacy.asset("item", "item_glimmer_cape"), "assets/item-glimmer_cape.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
