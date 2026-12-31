// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_starforge"));
  assert.equal(labels.itemChoice("item_starforge"), true);
  assert.equal(labels.equipmentPriority("starforge"), 2);
  assert.equal(labels.purchaseNote("starforge"), "");
  assert.equal(catalog.item("item_starforge"), "锻星炉");
  assert.equal(catalog.asset("item", "starforge"), "assets/catalog/item-starforge.webp");
  assert.equal(legacy.item("starforge"), "starforge");
  assert.equal(legacy.asset("item", "item_starforge"), "assets/item-starforge.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
