// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_moon_shard"));
  assert.equal(labels.itemChoice("item_moon_shard"), true);
  assert.equal(labels.equipmentPriority("moon_shard"), 2);
  assert.equal(labels.purchaseNote("moon_shard"), "");
  assert.equal(catalog.item("item_moon_shard"), "银月之晶");
  assert.equal(catalog.asset("item", "moon_shard"), "assets/catalog/item-moon_shard.webp");
  assert.equal(legacy.item("moon_shard"), "moon shard");
  assert.equal(legacy.asset("item", "item_moon_shard"), "assets/item-moon_shard.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
