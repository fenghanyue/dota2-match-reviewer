// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_minotaur_horn"));
  assert.equal(labels.itemChoice("item_minotaur_horn"), true);
  assert.equal(labels.equipmentPriority("minotaur_horn"), 2);
  assert.equal(labels.purchaseNote("minotaur_horn"), "");
  assert.equal(catalog.item("item_minotaur_horn"), "恶牛角");
  assert.equal(catalog.asset("item", "minotaur_horn"), "assets/catalog/item-minotaur_horn.webp");
  assert.equal(legacy.item("minotaur_horn"), "minotaur horn");
  assert.equal(legacy.asset("item", "item_minotaur_horn"), "assets/item-minotaur_horn.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
