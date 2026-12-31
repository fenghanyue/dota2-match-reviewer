// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_hood_of_defiance"));
  assert.equal(labels.itemChoice("item_hood_of_defiance"), true);
  assert.equal(labels.equipmentPriority("hood_of_defiance"), 2);
  assert.equal(labels.purchaseNote("hood_of_defiance"), "");
  assert.equal(catalog.item("item_hood_of_defiance"), "挑战头巾");
  assert.equal(catalog.asset("item", "hood_of_defiance"), "assets/catalog/item-hood_of_defiance.webp");
  assert.equal(legacy.item("hood_of_defiance"), "hood of defiance");
  assert.equal(legacy.asset("item", "item_hood_of_defiance"), "assets/item-hood_of_defiance.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
