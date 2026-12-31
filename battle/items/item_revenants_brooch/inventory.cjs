// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_revenants_brooch"));
  assert.equal(labels.itemChoice("item_revenants_brooch"), true);
  assert.equal(labels.equipmentPriority("revenants_brooch"), 2);
  assert.equal(labels.purchaseNote("revenants_brooch"), "");
  assert.equal(catalog.item("item_revenants_brooch"), "英灵胸针");
  assert.equal(catalog.asset("item", "revenants_brooch"), "assets/catalog/item-revenants_brooch.webp");
  assert.equal(legacy.item("revenants_brooch"), "revenants brooch");
  assert.equal(legacy.asset("item", "item_revenants_brooch"), "assets/item-revenants_brooch.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
