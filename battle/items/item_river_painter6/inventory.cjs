// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_river_painter6"));
  assert.equal(labels.itemChoice("item_river_painter6"), true);
  assert.equal(labels.equipmentPriority("river_painter6"), 2);
  assert.equal(labels.purchaseNote("river_painter6"), "");
  assert.equal(catalog.item("item_river_painter6"), "河水药瓶：魔水");
  assert.equal(catalog.asset("item", "river_painter6"), "assets/catalog/item-river_painter6.webp");
  assert.equal(legacy.item("river_painter6"), "river painter6");
  assert.equal(legacy.asset("item", "item_river_painter6"), "assets/item-river_painter6.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
