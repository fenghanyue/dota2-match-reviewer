// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_dagon_4"));
  assert.equal(labels.itemChoice("item_dagon_4"), true);
  assert.equal(labels.equipmentPriority("dagon_4"), 2);
  assert.equal(labels.purchaseNote("dagon_4"), "");
  assert.equal(catalog.item("item_dagon_4"), "达贡之神力");
  assert.equal(catalog.asset("item", "dagon_4"), "assets/catalog/item-dagon_4.webp");
  assert.equal(legacy.item("dagon_4"), "dagon 4");
  assert.equal(legacy.asset("item", "item_dagon_4"), "assets/item-dagon_4.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
