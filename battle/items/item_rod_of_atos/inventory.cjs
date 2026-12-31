// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_rod_of_atos"));
  assert.equal(labels.itemChoice("item_rod_of_atos"), true);
  assert.equal(labels.equipmentPriority("rod_of_atos"), 2);
  assert.equal(labels.purchaseNote("rod_of_atos"), "");
  assert.equal(catalog.item("item_rod_of_atos"), "阿托斯之棍");
  assert.equal(catalog.asset("item", "rod_of_atos"), "assets/catalog/item-rod_of_atos.webp");
  assert.equal(legacy.item("rod_of_atos"), "rod of atos");
  assert.equal(legacy.asset("item", "item_rod_of_atos"), "assets/item-rod_of_atos.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
