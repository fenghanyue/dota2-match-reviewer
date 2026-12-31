// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_psychic_headband"));
  assert.equal(labels.itemChoice("item_psychic_headband"), true);
  assert.equal(labels.equipmentPriority("psychic_headband"), 2);
  assert.equal(labels.purchaseNote("psychic_headband"), "");
  assert.equal(catalog.item("item_psychic_headband"), "通灵头带");
  assert.equal(catalog.asset("item", "psychic_headband"), "assets/catalog/item-psychic_headband.webp");
  assert.equal(legacy.item("psychic_headband"), "psychic headband");
  assert.equal(legacy.asset("item", "item_psychic_headband"), "assets/item-psychic_headband.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
