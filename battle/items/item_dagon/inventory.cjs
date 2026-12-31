// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_dagon"));
  assert.equal(labels.itemChoice("item_dagon"), true);
  assert.equal(labels.equipmentPriority("dagon"), 2);
  assert.equal(labels.purchaseNote("dagon"), "");
  assert.equal(catalog.item("item_dagon"), "达贡之神力");
  assert.equal(catalog.asset("item", "dagon"), "assets/catalog/item-dagon.webp");
  assert.equal(legacy.item("dagon"), "dagon");
  assert.equal(legacy.asset("item", "item_dagon"), "assets/item-dagon.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
