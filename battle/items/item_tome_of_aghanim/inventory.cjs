// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_tome_of_aghanim"));
  assert.equal(labels.itemChoice("item_tome_of_aghanim"), true);
  assert.equal(labels.equipmentPriority("tome_of_aghanim"), 2);
  assert.equal(labels.purchaseNote("tome_of_aghanim"), "");
  assert.equal(catalog.item("item_tome_of_aghanim"), "阿哈利姆之书");
  assert.equal(catalog.asset("item", "tome_of_aghanim"), "assets/catalog/item-tome_of_aghanim.webp");
  assert.equal(legacy.item("tome_of_aghanim"), "tome of aghanim");
  assert.equal(legacy.asset("item", "item_tome_of_aghanim"), "assets/item-tome_of_aghanim.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
