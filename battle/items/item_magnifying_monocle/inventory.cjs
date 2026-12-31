// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_magnifying_monocle"));
  assert.equal(labels.itemChoice("item_magnifying_monocle"), true);
  assert.equal(labels.equipmentPriority("magnifying_monocle"), 2);
  assert.equal(labels.purchaseNote("magnifying_monocle"), "");
  assert.equal(catalog.item("item_magnifying_monocle"), "放大单片镜");
  assert.equal(catalog.asset("item", "magnifying_monocle"), "assets/catalog/item-magnifying_monocle.webp");
  assert.equal(legacy.item("magnifying_monocle"), "magnifying monocle");
  assert.equal(legacy.asset("item", "item_magnifying_monocle"), "assets/item-magnifying_monocle.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
