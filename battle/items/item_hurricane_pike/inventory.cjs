// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_hurricane_pike"));
  assert.equal(labels.itemChoice("item_hurricane_pike"), true);
  assert.equal(labels.equipmentPriority("hurricane_pike"), 2);
  assert.equal(labels.purchaseNote("hurricane_pike"), "");
  assert.equal(catalog.item("item_hurricane_pike"), "飓风长戟");
  assert.equal(catalog.asset("item", "hurricane_pike"), "assets/catalog/item-hurricane_pike.webp");
  assert.equal(legacy.item("hurricane_pike"), "hurricane pike");
  assert.equal(legacy.asset("item", "item_hurricane_pike"), "assets/item-hurricane_pike.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
