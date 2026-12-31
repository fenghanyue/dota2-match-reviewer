// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_tango"));
  assert.equal(labels.itemChoice("item_tango"), true);
  assert.equal(labels.equipmentPriority("tango"), 0);
  assert.equal(labels.purchaseNote("tango"), "");
  assert.equal(catalog.item("item_tango"), "树之祭祀");
  assert.equal(catalog.asset("item", "tango"), "assets/catalog/item-tango.webp");
  assert.equal(legacy.item("tango"), "树之祭祀");
  assert.equal(legacy.asset("item", "item_tango"), "assets/item-tango.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
