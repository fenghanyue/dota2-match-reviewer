// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_phylactery"));
  assert.equal(labels.itemChoice("item_phylactery"), true);
  assert.equal(labels.equipmentPriority("phylactery"), 2);
  assert.equal(labels.purchaseNote("phylactery"), "");
  assert.equal(catalog.item("item_phylactery"), "灵匣");
  assert.equal(catalog.asset("item", "phylactery"), "assets/catalog/item-phylactery.webp");
  assert.equal(legacy.item("phylactery"), "phylactery");
  assert.equal(legacy.asset("item", "item_phylactery"), "assets/item-phylactery.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
