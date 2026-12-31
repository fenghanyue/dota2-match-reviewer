// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_berserkers_sabatons"));
  assert.equal(labels.itemChoice("item_berserkers_sabatons"), true);
  assert.equal(labels.equipmentPriority("berserkers_sabatons"), 2);
  assert.equal(labels.purchaseNote("berserkers_sabatons"), "");
  assert.equal(catalog.item("item_berserkers_sabatons"), "莫尔迪基安的护足");
  assert.equal(catalog.asset("item", "berserkers_sabatons"), "assets/catalog/item-berserkers_sabatons.webp");
  assert.equal(legacy.item("berserkers_sabatons"), "berserkers sabatons");
  assert.equal(legacy.asset("item", "item_berserkers_sabatons"), "assets/item-berserkers_sabatons.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
