// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_skadi"));
  assert.equal(labels.itemChoice("item_skadi"), true);
  assert.equal(labels.equipmentPriority("skadi"), 2);
  assert.equal(labels.purchaseNote("skadi"), "");
  assert.equal(catalog.item("item_skadi"), "斯嘉蒂之眼");
  assert.equal(catalog.asset("item", "skadi"), "assets/catalog/item-skadi.webp");
  assert.equal(legacy.item("skadi"), "skadi");
  assert.equal(legacy.asset("item", "item_skadi"), "assets/item-skadi.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
