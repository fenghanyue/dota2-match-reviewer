// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_dagon_3"));
  assert.equal(labels.itemChoice("item_dagon_3"), true);
  assert.equal(labels.equipmentPriority("dagon_3"), 2);
  assert.equal(labels.purchaseNote("dagon_3"), "");
  assert.equal(catalog.item("item_dagon_3"), "达贡之神力");
  assert.equal(catalog.asset("item", "dagon_3"), "assets/catalog/item-dagon_3.webp");
  assert.equal(legacy.item("dagon_3"), "dagon 3");
  assert.equal(legacy.asset("item", "item_dagon_3"), "assets/item-dagon_3.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
