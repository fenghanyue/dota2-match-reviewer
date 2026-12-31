// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_force_field"));
  assert.equal(labels.itemChoice("item_force_field"), true);
  assert.equal(labels.equipmentPriority("force_field"), 2);
  assert.equal(labels.purchaseNote("force_field"), "");
  assert.equal(catalog.item("item_force_field"), "秘术师铠甲");
  assert.equal(catalog.asset("item", "force_field"), "assets/catalog/item-force_field.webp");
  assert.equal(legacy.item("force_field"), "force field");
  assert.equal(legacy.asset("item", "item_force_field"), "assets/item-force_field.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
