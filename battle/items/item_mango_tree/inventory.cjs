// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_mango_tree"));
  assert.equal(labels.itemChoice("item_mango_tree"), true);
  assert.equal(labels.equipmentPriority("mango_tree"), 2);
  assert.equal(labels.purchaseNote("mango_tree"), "");
  assert.equal(catalog.item("item_mango_tree"), "芒果树");
  assert.equal(catalog.asset("item", "mango_tree"), "assets/catalog/item-mango_tree.webp");
  assert.equal(legacy.item("mango_tree"), "mango tree");
  assert.equal(legacy.asset("item", "item_mango_tree"), "assets/item-mango_tree.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
