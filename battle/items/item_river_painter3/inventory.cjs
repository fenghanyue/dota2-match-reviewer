// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_river_painter3"));
  assert.equal(labels.itemChoice("item_river_painter3"), true);
  assert.equal(labels.equipmentPriority("river_painter3"), 2);
  assert.equal(labels.purchaseNote("river_painter3"), "");
  assert.equal(catalog.item("item_river_painter3"), "河水药瓶：烂泥");
  assert.equal(catalog.asset("item", "river_painter3"), "assets/catalog/item-river_painter3.webp");
  assert.equal(legacy.item("river_painter3"), "river painter3");
  assert.equal(legacy.asset("item", "item_river_painter3"), "assets/item-river_painter3.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
