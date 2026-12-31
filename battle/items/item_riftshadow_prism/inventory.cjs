// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_riftshadow_prism"));
  assert.equal(labels.itemChoice("item_riftshadow_prism"), true);
  assert.equal(labels.equipmentPriority("riftshadow_prism"), 2);
  assert.equal(labels.purchaseNote("riftshadow_prism"), "");
  assert.equal(catalog.item("item_riftshadow_prism"), "影墟棱晶");
  assert.equal(catalog.asset("item", "riftshadow_prism"), "assets/catalog/item-riftshadow_prism.webp");
  assert.equal(legacy.item("riftshadow_prism"), "riftshadow prism");
  assert.equal(legacy.asset("item", "item_riftshadow_prism"), "assets/item-riftshadow_prism.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
