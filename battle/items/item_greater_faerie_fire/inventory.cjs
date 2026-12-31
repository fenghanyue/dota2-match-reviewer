// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_greater_faerie_fire"));
  assert.equal(labels.itemChoice("item_greater_faerie_fire"), true);
  assert.equal(labels.equipmentPriority("greater_faerie_fire"), 0);
  assert.equal(labels.purchaseNote("greater_faerie_fire"), "");
  assert.equal(catalog.item("item_greater_faerie_fire"), "高级仙灵之火");
  assert.equal(catalog.asset("item", "greater_faerie_fire"), "assets/catalog/item-greater_faerie_fire.webp");
  assert.equal(legacy.item("greater_faerie_fire"), "greater faerie fire");
  assert.equal(legacy.asset("item", "item_greater_faerie_fire"), "assets/item-greater_faerie_fire.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
