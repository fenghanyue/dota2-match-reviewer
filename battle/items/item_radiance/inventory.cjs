// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_radiance"));
  assert.equal(labels.itemChoice("item_radiance"), true);
  assert.equal(labels.equipmentPriority("radiance"), 2);
  assert.equal(labels.purchaseNote("radiance"), "");
  assert.equal(catalog.item("item_radiance"), "辉耀");
  assert.equal(catalog.asset("item", "radiance"), "assets/catalog/item-radiance.webp");
  assert.equal(legacy.item("radiance"), "radiance");
  assert.equal(legacy.asset("item", "item_radiance"), "assets/item-radiance.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
