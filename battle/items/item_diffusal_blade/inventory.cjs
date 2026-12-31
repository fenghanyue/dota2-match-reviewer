// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_diffusal_blade"));
  assert.equal(labels.itemChoice("item_diffusal_blade"), true);
  assert.equal(labels.equipmentPriority("diffusal_blade"), 2);
  assert.equal(labels.purchaseNote("diffusal_blade"), "");
  assert.equal(catalog.item("item_diffusal_blade"), "净魂之刃");
  assert.equal(catalog.asset("item", "diffusal_blade"), "assets/catalog/item-diffusal_blade.webp");
  assert.equal(legacy.item("diffusal_blade"), "diffusal blade");
  assert.equal(legacy.asset("item", "item_diffusal_blade"), "assets/item-diffusal_blade.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
