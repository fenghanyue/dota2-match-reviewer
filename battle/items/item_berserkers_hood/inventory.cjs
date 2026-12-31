// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_berserkers_hood"));
  assert.equal(labels.itemChoice("item_berserkers_hood"), true);
  assert.equal(labels.equipmentPriority("berserkers_hood"), 2);
  assert.equal(labels.purchaseNote("berserkers_hood"), "");
  assert.equal(catalog.item("item_berserkers_hood"), "狂战士头巾");
  assert.equal(catalog.asset("item", "berserkers_hood"), null);
  assert.equal(legacy.item("berserkers_hood"), "berserkers hood");
  assert.equal(legacy.asset("item", "item_berserkers_hood"), "assets/item-berserkers_hood.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, item: () => ''}};
}

module.exports = {verify, invalid};
