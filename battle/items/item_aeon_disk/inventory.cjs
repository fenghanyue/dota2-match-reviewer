// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_aeon_disk"));
  assert.equal(labels.itemChoice("item_aeon_disk"), true);
  assert.equal(labels.equipmentPriority("aeon_disk"), 2);
  assert.equal(labels.purchaseNote("aeon_disk"), "");
  assert.equal(catalog.item("item_aeon_disk"), "永恒之盘");
  assert.equal(catalog.asset("item", "aeon_disk"), "assets/catalog/item-aeon_disk.webp");
  assert.equal(legacy.item("aeon_disk"), "aeon disk");
  assert.equal(legacy.asset("item", "item_aeon_disk"), "assets/item-aeon_disk.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
