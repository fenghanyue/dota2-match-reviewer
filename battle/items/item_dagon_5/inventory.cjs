// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_dagon_5"));
  assert.equal(labels.itemChoice("item_dagon_5"), true);
  assert.equal(labels.equipmentPriority("dagon_5"), 2);
  assert.equal(labels.purchaseNote("dagon_5"), "");
  assert.equal(catalog.item("item_dagon_5"), "达贡之神力");
  assert.equal(catalog.asset("item", "dagon_5"), "assets/catalog/item-dagon_5.webp");
  assert.equal(legacy.item("dagon_5"), "dagon 5");
  assert.equal(legacy.asset("item", "item_dagon_5"), "assets/item-dagon_5.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
