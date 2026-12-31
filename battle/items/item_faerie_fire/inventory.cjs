// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_faerie_fire"));
  assert.equal(labels.itemChoice("item_faerie_fire"), true);
  assert.equal(labels.equipmentPriority("faerie_fire"), 0);
  assert.equal(labels.purchaseNote("faerie_fire"), "");
  assert.equal(catalog.item("item_faerie_fire"), "仙灵之火");
  assert.equal(catalog.asset("item", "faerie_fire"), "assets/catalog/item-faerie_fire.webp");
  assert.equal(legacy.item("faerie_fire"), "faerie fire");
  assert.equal(legacy.asset("item", "item_faerie_fire"), "assets/item-faerie_fire.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
