// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ghost"));
  assert.equal(labels.itemChoice("item_ghost"), true);
  assert.equal(labels.equipmentPriority("ghost"), 2);
  assert.equal(labels.purchaseNote("ghost"), "");
  assert.equal(catalog.item("item_ghost"), "幽魂权杖");
  assert.equal(catalog.asset("item", "ghost"), "assets/catalog/item-ghost.webp");
  assert.equal(legacy.item("ghost"), "ghost");
  assert.equal(legacy.asset("item", "item_ghost"), "assets/item-ghost.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
