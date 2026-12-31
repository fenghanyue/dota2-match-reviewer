// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_boots_of_bearing"));
  assert.equal(labels.itemChoice("item_boots_of_bearing"), true);
  assert.equal(labels.equipmentPriority("boots_of_bearing"), 2);
  assert.equal(labels.purchaseNote("boots_of_bearing"), "");
  assert.equal(catalog.item("item_boots_of_bearing"), "宽容之靴");
  assert.equal(catalog.asset("item", "boots_of_bearing"), "assets/catalog/item-boots_of_bearing.webp");
  assert.equal(legacy.item("boots_of_bearing"), "boots of bearing");
  assert.equal(legacy.asset("item", "item_boots_of_bearing"), "assets/item-boots_of_bearing.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
