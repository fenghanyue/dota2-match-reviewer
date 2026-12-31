// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ironwood_tree"));
  assert.equal(labels.itemChoice("item_ironwood_tree"), true);
  assert.equal(labels.equipmentPriority("ironwood_tree"), 2);
  assert.equal(labels.purchaseNote("ironwood_tree"), "");
  assert.equal(catalog.item("item_ironwood_tree"), "铁树之木");
  assert.equal(catalog.asset("item", "ironwood_tree"), "assets/catalog/item-ironwood_tree.webp");
  assert.equal(legacy.item("ironwood_tree"), "ironwood tree");
  assert.equal(legacy.asset("item", "item_ironwood_tree"), "assets/item-ironwood_tree.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
