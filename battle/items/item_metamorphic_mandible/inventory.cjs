// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_metamorphic_mandible"));
  assert.equal(labels.itemChoice("item_metamorphic_mandible"), true);
  assert.equal(labels.equipmentPriority("metamorphic_mandible"), 2);
  assert.equal(labels.purchaseNote("metamorphic_mandible"), "");
  assert.equal(catalog.item("item_metamorphic_mandible"), "变态上颚");
  assert.equal(catalog.asset("item", "metamorphic_mandible"), "assets/catalog/item-metamorphic_mandible.webp");
  assert.equal(legacy.item("metamorphic_mandible"), "metamorphic mandible");
  assert.equal(legacy.asset("item", "item_metamorphic_mandible"), "assets/item-metamorphic_mandible.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
