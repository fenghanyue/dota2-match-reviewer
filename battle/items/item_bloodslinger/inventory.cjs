// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_bloodslinger"));
  assert.equal(labels.itemChoice("item_bloodslinger"), true);
  assert.equal(labels.equipmentPriority("bloodslinger"), 2);
  assert.equal(labels.purchaseNote("bloodslinger"), "");
  assert.equal(catalog.item("item_bloodslinger"), "血腥投带");
  assert.equal(catalog.asset("item", "bloodslinger"), "assets/catalog/item-bloodslinger.webp");
  assert.equal(legacy.item("bloodslinger"), "bloodslinger");
  assert.equal(legacy.asset("item", "item_bloodslinger"), "assets/item-bloodslinger.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
