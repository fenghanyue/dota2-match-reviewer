// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ancient_guardian"));
  assert.equal(labels.itemChoice("item_ancient_guardian"), true);
  assert.equal(labels.equipmentPriority("ancient_guardian"), 2);
  assert.equal(labels.purchaseNote("ancient_guardian"), "");
  assert.equal(catalog.item("item_ancient_guardian"), "遗迹守护者");
  assert.equal(catalog.asset("item", "ancient_guardian"), "assets/catalog/item-ancient_guardian.webp");
  assert.equal(legacy.item("ancient_guardian"), "ancient guardian");
  assert.equal(legacy.asset("item", "item_ancient_guardian"), "assets/item-ancient_guardian.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
