// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_maelstrom"));
  assert.equal(labels.itemChoice("item_maelstrom"), true);
  assert.equal(labels.equipmentPriority("maelstrom"), 2);
  assert.equal(labels.purchaseNote("maelstrom"), "");
  assert.equal(catalog.item("item_maelstrom"), "漩涡");
  assert.equal(catalog.asset("item", "maelstrom"), "assets/catalog/item-maelstrom.webp");
  assert.equal(legacy.item("maelstrom"), "maelstrom");
  assert.equal(legacy.asset("item", "item_maelstrom"), "assets/item-maelstrom.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
