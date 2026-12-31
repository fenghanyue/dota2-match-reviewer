// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_refresher_shard"));
  assert.equal(labels.itemChoice("item_refresher_shard"), true);
  assert.equal(labels.equipmentPriority("refresher_shard"), 2);
  assert.equal(labels.purchaseNote("refresher_shard"), "");
  assert.equal(catalog.item("item_refresher_shard"), "刷新球碎片");
  assert.equal(catalog.asset("item", "refresher_shard"), "assets/catalog/item-refresher_shard.webp");
  assert.equal(legacy.item("refresher_shard"), "refresher shard");
  assert.equal(legacy.asset("item", "item_refresher_shard"), "assets/item-refresher_shard.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
