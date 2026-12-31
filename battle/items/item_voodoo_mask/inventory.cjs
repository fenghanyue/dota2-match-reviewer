// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_voodoo_mask"));
  assert.equal(labels.itemChoice("item_voodoo_mask"), true);
  assert.equal(labels.equipmentPriority("voodoo_mask"), 2);
  assert.equal(labels.purchaseNote("voodoo_mask"), "");
  assert.equal(catalog.item("item_voodoo_mask"), "巫毒面具");
  assert.equal(catalog.asset("item", "voodoo_mask"), "assets/catalog/item-voodoo_mask.webp");
  assert.equal(legacy.item("voodoo_mask"), "voodoo mask");
  assert.equal(legacy.asset("item", "item_voodoo_mask"), "assets/item-voodoo_mask.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
