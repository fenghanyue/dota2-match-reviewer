// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_lesser_crit"));
  assert.equal(labels.itemChoice("item_lesser_crit"), true);
  assert.equal(labels.equipmentPriority("lesser_crit"), 2);
  assert.equal(labels.purchaseNote("lesser_crit"), "");
  assert.equal(catalog.item("item_lesser_crit"), "水晶剑");
  assert.equal(catalog.asset("item", "lesser_crit"), "assets/catalog/item-lesser_crit.webp");
  assert.equal(legacy.item("lesser_crit"), "lesser crit");
  assert.equal(legacy.asset("item", "item_lesser_crit"), "assets/item-lesser_crit.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
