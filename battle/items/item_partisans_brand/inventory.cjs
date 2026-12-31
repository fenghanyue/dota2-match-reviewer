// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_partisans_brand"));
  assert.equal(labels.itemChoice("item_partisans_brand"), true);
  assert.equal(labels.equipmentPriority("partisans_brand"), 2);
  assert.equal(labels.purchaseNote("partisans_brand"), "");
  assert.equal(catalog.item("item_partisans_brand"), "天游烙印");
  assert.equal(catalog.asset("item", "partisans_brand"), "assets/catalog/item-partisans_brand.webp");
  assert.equal(legacy.item("partisans_brand"), "partisans brand");
  assert.equal(legacy.asset("item", "item_partisans_brand"), "assets/item-partisans_brand.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
