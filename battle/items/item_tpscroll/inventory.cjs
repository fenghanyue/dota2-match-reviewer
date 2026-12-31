// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_tpscroll"));
  assert.equal(labels.itemChoice("item_tpscroll"), true);
  assert.equal(labels.equipmentPriority("tpscroll"), 0);
  assert.equal(labels.purchaseNote("tpscroll"), "");
  assert.equal(catalog.item("item_tpscroll"), "回城卷轴");
  assert.equal(catalog.asset("item", "tpscroll"), "assets/catalog/item-tpscroll.webp");
  assert.equal(legacy.item("tpscroll"), "tpscroll");
  assert.equal(legacy.asset("item", "item_tpscroll"), "assets/item-tpscroll.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
