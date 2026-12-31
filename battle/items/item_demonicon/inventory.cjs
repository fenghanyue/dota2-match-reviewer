// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_demonicon"));
  assert.equal(labels.itemChoice("item_demonicon"), true);
  assert.equal(labels.equipmentPriority("demonicon"), 2);
  assert.equal(labels.purchaseNote("demonicon"), "");
  assert.equal(catalog.item("item_demonicon"), "冥灵书");
  assert.equal(catalog.asset("item", "demonicon"), "assets/catalog/item-demonicon.webp");
  assert.equal(legacy.item("demonicon"), "demonicon");
  assert.equal(legacy.asset("item", "item_demonicon"), "assets/item-demonicon.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
