// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_woodland_striders"));
  assert.equal(labels.itemChoice("item_woodland_striders"), true);
  assert.equal(labels.equipmentPriority("woodland_striders"), 2);
  assert.equal(labels.purchaseNote("woodland_striders"), "");
  assert.equal(catalog.item("item_woodland_striders"), "林地神行靴");
  assert.equal(catalog.asset("item", "woodland_striders"), "assets/catalog/item-woodland_striders.webp");
  assert.equal(legacy.item("woodland_striders"), "woodland striders");
  assert.equal(legacy.asset("item", "item_woodland_striders"), "assets/item-woodland_striders.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
