// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_polliwog_charm"));
  assert.equal(labels.itemChoice("item_polliwog_charm"), true);
  assert.equal(labels.equipmentPriority("polliwog_charm"), 2);
  assert.equal(labels.purchaseNote("polliwog_charm"), "");
  assert.equal(catalog.item("item_polliwog_charm"), "蝌蚪护符");
  assert.equal(catalog.asset("item", "polliwog_charm"), "assets/catalog/item-polliwog_charm.webp");
  assert.equal(legacy.item("polliwog_charm"), "polliwog charm");
  assert.equal(legacy.asset("item", "item_polliwog_charm"), "assets/item-polliwog_charm.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
