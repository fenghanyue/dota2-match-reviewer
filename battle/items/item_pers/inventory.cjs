// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_pers"));
  assert.equal(labels.itemChoice("item_pers"), true);
  assert.equal(labels.equipmentPriority("pers"), 1);
  assert.equal(labels.purchaseNote("pers"), "");
  assert.equal(catalog.item("item_pers"), "坚韧球");
  assert.equal(catalog.asset("item", "pers"), "assets/catalog/item-pers.webp");
  assert.equal(legacy.item("pers"), "pers");
  assert.equal(legacy.asset("item", "item_pers"), "assets/item-pers.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
