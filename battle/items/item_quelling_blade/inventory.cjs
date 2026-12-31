// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_quelling_blade"));
  assert.equal(labels.itemChoice("item_quelling_blade"), true);
  assert.equal(labels.equipmentPriority("quelling_blade"), 1);
  assert.equal(labels.purchaseNote("quelling_blade"), "");
  assert.equal(catalog.item("item_quelling_blade"), "压制之刃");
  assert.equal(catalog.asset("item", "quelling_blade"), "assets/catalog/item-quelling_blade.webp");
  assert.equal(legacy.item("quelling_blade"), "补刀斧");
  assert.equal(legacy.asset("item", "item_quelling_blade"), "assets/item-quelling_blade.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
