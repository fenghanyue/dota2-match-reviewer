// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_duelist_gloves"));
  assert.equal(labels.itemChoice("item_duelist_gloves"), true);
  assert.equal(labels.equipmentPriority("duelist_gloves"), 2);
  assert.equal(labels.purchaseNote("duelist_gloves"), "");
  assert.equal(catalog.item("item_duelist_gloves"), "决斗家手套");
  assert.equal(catalog.asset("item", "duelist_gloves"), "assets/catalog/item-duelist_gloves.webp");
  assert.equal(legacy.item("duelist_gloves"), "duelist gloves");
  assert.equal(legacy.asset("item", "item_duelist_gloves"), "assets/item-duelist_gloves.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
