// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ocean_heart"));
  assert.equal(labels.itemChoice("item_ocean_heart"), true);
  assert.equal(labels.equipmentPriority("ocean_heart"), 2);
  assert.equal(labels.purchaseNote("ocean_heart"), "");
  assert.equal(catalog.item("item_ocean_heart"), "海洋之心");
  assert.equal(catalog.asset("item", "ocean_heart"), "assets/catalog/item-ocean_heart.webp");
  assert.equal(legacy.item("ocean_heart"), "ocean heart");
  assert.equal(legacy.asset("item", "item_ocean_heart"), "assets/item-ocean_heart.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
