// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_eternal_shroud"));
  assert.equal(labels.itemChoice("item_eternal_shroud"), true);
  assert.equal(labels.equipmentPriority("eternal_shroud"), 2);
  assert.equal(labels.purchaseNote("eternal_shroud"), "");
  assert.equal(catalog.item("item_eternal_shroud"), "永世法衣");
  assert.equal(catalog.asset("item", "eternal_shroud"), "assets/catalog/item-eternal_shroud.webp");
  assert.equal(legacy.item("eternal_shroud"), "eternal shroud");
  assert.equal(legacy.asset("item", "item_eternal_shroud"), "assets/item-eternal_shroud.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
