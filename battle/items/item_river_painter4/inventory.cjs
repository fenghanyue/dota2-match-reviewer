// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_river_painter4"));
  assert.equal(labels.itemChoice("item_river_painter4"), true);
  assert.equal(labels.equipmentPriority("river_painter4"), 2);
  assert.equal(labels.purchaseNote("river_painter4"), "");
  assert.equal(catalog.item("item_river_painter4"), "河水药瓶：油污");
  assert.equal(catalog.asset("item", "river_painter4"), "assets/catalog/item-river_painter4.webp");
  assert.equal(legacy.item("river_painter4"), "river painter4");
  assert.equal(legacy.asset("item", "item_river_painter4"), "assets/item-river_painter4.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
