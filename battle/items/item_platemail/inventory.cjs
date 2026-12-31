// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_platemail"));
  assert.equal(labels.itemChoice("item_platemail"), true);
  assert.equal(labels.equipmentPriority("platemail"), 2);
  assert.equal(labels.purchaseNote("platemail"), "");
  assert.equal(catalog.item("item_platemail"), "板甲");
  assert.equal(catalog.asset("item", "platemail"), "assets/catalog/item-platemail.webp");
  assert.equal(legacy.item("platemail"), "platemail");
  assert.equal(legacy.asset("item", "item_platemail"), "assets/item-platemail.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
