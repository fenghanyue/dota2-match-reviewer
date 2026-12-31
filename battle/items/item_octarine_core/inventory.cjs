// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_octarine_core"));
  assert.equal(labels.itemChoice("item_octarine_core"), true);
  assert.equal(labels.equipmentPriority("octarine_core"), 2);
  assert.equal(labels.purchaseNote("octarine_core"), "");
  assert.equal(catalog.item("item_octarine_core"), "玲珑心");
  assert.equal(catalog.asset("item", "octarine_core"), "assets/catalog/item-octarine_core.webp");
  assert.equal(legacy.item("octarine_core"), "octarine core");
  assert.equal(legacy.asset("item", "item_octarine_core"), "assets/item-octarine_core.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
