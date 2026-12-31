// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_paintball"));
  assert.equal(labels.itemChoice("item_paintball"), true);
  assert.equal(labels.equipmentPriority("paintball"), 2);
  assert.equal(labels.purchaseNote("paintball"), "");
  assert.equal(catalog.item("item_paintball"), "仙灵榴弹");
  assert.equal(catalog.asset("item", "paintball"), "assets/catalog/item-paintball.webp");
  assert.equal(legacy.item("paintball"), "paintball");
  assert.equal(legacy.asset("item", "item_paintball"), "assets/item-paintball.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
