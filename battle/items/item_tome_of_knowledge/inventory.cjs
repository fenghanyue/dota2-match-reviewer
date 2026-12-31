// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_tome_of_knowledge"));
  assert.equal(labels.itemChoice("item_tome_of_knowledge"), true);
  assert.equal(labels.equipmentPriority("tome_of_knowledge"), 0);
  assert.equal(labels.purchaseNote("tome_of_knowledge"), "");
  assert.equal(catalog.item("item_tome_of_knowledge"), "知识之书");
  assert.equal(catalog.asset("item", "tome_of_knowledge"), "assets/catalog/item-tome_of_knowledge.webp");
  assert.equal(legacy.item("tome_of_knowledge"), "tome of knowledge");
  assert.equal(legacy.asset("item", "item_tome_of_knowledge"), "assets/item-tome_of_knowledge.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
