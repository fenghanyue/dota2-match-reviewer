// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_elixer"));
  assert.equal(labels.itemChoice("item_elixer"), true);
  assert.equal(labels.equipmentPriority("elixer"), 2);
  assert.equal(labels.purchaseNote("elixer"), "");
  assert.equal(catalog.item("item_elixer"), "万灵药水");
  assert.equal(catalog.asset("item", "elixer"), "assets/catalog/item-elixer.webp");
  assert.equal(legacy.item("elixer"), "elixer");
  assert.equal(legacy.asset("item", "item_elixer"), "assets/item-elixer.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
