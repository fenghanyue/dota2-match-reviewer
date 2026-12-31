// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ancient_janggo"));
  assert.equal(labels.itemChoice("item_ancient_janggo"), true);
  assert.equal(labels.equipmentPriority("ancient_janggo"), 2);
  assert.equal(labels.purchaseNote("ancient_janggo"), "");
  assert.equal(catalog.item("item_ancient_janggo"), "韧鼓");
  assert.equal(catalog.asset("item", "ancient_janggo"), "assets/catalog/item-ancient_janggo.webp");
  assert.equal(legacy.item("ancient_janggo"), "ancient janggo");
  assert.equal(legacy.asset("item", "item_ancient_janggo"), "assets/item-ancient_janggo.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
