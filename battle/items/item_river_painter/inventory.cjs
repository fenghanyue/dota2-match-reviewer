// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_river_painter"));
  assert.equal(labels.itemChoice("item_river_painter"), true);
  assert.equal(labels.equipmentPriority("river_painter"), 2);
  assert.equal(labels.purchaseNote("river_painter"), "");
  assert.equal(catalog.item("item_river_painter"), "河水药瓶：液铬");
  assert.equal(catalog.asset("item", "river_painter"), "assets/catalog/item-river_painter.webp");
  assert.equal(legacy.item("river_painter"), "river painter");
  assert.equal(legacy.asset("item", "item_river_painter"), "assets/item-river_painter.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
