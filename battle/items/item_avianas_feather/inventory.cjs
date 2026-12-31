// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_avianas_feather"));
  assert.equal(labels.itemChoice("item_avianas_feather"), true);
  assert.equal(labels.equipmentPriority("avianas_feather"), 2);
  assert.equal(labels.purchaseNote("avianas_feather"), "");
  assert.equal(catalog.item("item_avianas_feather"), "艾维娜之羽");
  assert.equal(catalog.asset("item", "avianas_feather"), "assets/catalog/item-avianas_feather.webp");
  assert.equal(legacy.item("avianas_feather"), "avianas feather");
  assert.equal(legacy.asset("item", "item_avianas_feather"), "assets/item-avianas_feather.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
