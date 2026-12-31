// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_tango_single"));
  assert.equal(labels.itemChoice("item_tango_single"), true);
  assert.equal(labels.equipmentPriority("tango_single"), 0);
  assert.equal(labels.purchaseNote("tango_single"), "");
  assert.equal(catalog.item("item_tango_single"), "树之祭祀（共享）");
  assert.equal(catalog.asset("item", "tango_single"), "assets/catalog/item-tango_single.webp");
  assert.equal(legacy.item("tango_single"), "tango single");
  assert.equal(legacy.asset("item", "item_tango_single"), "assets/item-tango_single.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
