// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_river_painter2"));
  assert.equal(labels.itemChoice("item_river_painter2"), true);
  assert.equal(labels.equipmentPriority("river_painter2"), 2);
  assert.equal(labels.purchaseNote("river_painter2"), "");
  assert.equal(catalog.item("item_river_painter2"), "河水药瓶：干涸");
  assert.equal(catalog.asset("item", "river_painter2"), "assets/catalog/item-river_painter2.webp");
  assert.equal(legacy.item("river_painter2"), "river painter2");
  assert.equal(legacy.asset("item", "item_river_painter2"), "assets/item-river_painter2.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
