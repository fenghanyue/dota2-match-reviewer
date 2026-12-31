// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_dagon_2"));
  assert.equal(labels.itemChoice("item_dagon_2"), true);
  assert.equal(labels.equipmentPriority("dagon_2"), 2);
  assert.equal(labels.purchaseNote("dagon_2"), "");
  assert.equal(catalog.item("item_dagon_2"), "达贡之神力");
  assert.equal(catalog.asset("item", "dagon_2"), "assets/catalog/item-dagon_2.webp");
  assert.equal(legacy.item("dagon_2"), "dagon 2");
  assert.equal(legacy.asset("item", "item_dagon_2"), "assets/item-dagon_2.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
