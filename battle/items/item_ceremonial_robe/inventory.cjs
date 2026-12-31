// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ceremonial_robe"));
  assert.equal(labels.itemChoice("item_ceremonial_robe"), true);
  assert.equal(labels.equipmentPriority("ceremonial_robe"), 2);
  assert.equal(labels.purchaseNote("ceremonial_robe"), "");
  assert.equal(catalog.item("item_ceremonial_robe"), "祭礼长袍");
  assert.equal(catalog.asset("item", "ceremonial_robe"), "assets/catalog/item-ceremonial_robe.webp");
  assert.equal(legacy.item("ceremonial_robe"), "ceremonial robe");
  assert.equal(legacy.asset("item", "item_ceremonial_robe"), "assets/item-ceremonial_robe.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
