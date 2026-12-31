// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_nemesis_curse"));
  assert.equal(labels.itemChoice("item_nemesis_curse"), true);
  assert.equal(labels.equipmentPriority("nemesis_curse"), 2);
  assert.equal(labels.purchaseNote("nemesis_curse"), "");
  assert.equal(catalog.item("item_nemesis_curse"), "天诛之咒");
  assert.equal(catalog.asset("item", "nemesis_curse"), "assets/catalog/item-nemesis_curse.webp");
  assert.equal(legacy.item("nemesis_curse"), "nemesis curse");
  assert.equal(legacy.asset("item", "item_nemesis_curse"), "assets/item-nemesis_curse.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
