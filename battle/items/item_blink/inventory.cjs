// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_blink"));
  assert.equal(labels.itemChoice("item_blink"), true);
  assert.equal(labels.equipmentPriority("blink"), 2);
  assert.equal(labels.purchaseNote("blink"), "");
  assert.equal(catalog.item("item_blink"), "闪烁匕首");
  assert.equal(catalog.asset("item", "blink"), "assets/catalog/item-blink.webp");
  assert.equal(legacy.item("blink"), "闪烁匕首");
  assert.equal(legacy.asset("item", "item_blink"), "assets/item-blink.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
