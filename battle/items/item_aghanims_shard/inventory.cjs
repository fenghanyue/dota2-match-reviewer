// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_aghanims_shard"));
  assert.equal(labels.itemChoice("item_aghanims_shard"), true);
  assert.equal(labels.equipmentPriority("aghanims_shard"), 2);
  assert.equal(labels.purchaseNote("aghanims_shard"), "");
  assert.equal(catalog.item("item_aghanims_shard"), "阿哈利姆魔晶");
  assert.equal(catalog.asset("item", "aghanims_shard"), "assets/catalog/item-aghanims_shard.webp");
  assert.equal(legacy.item("aghanims_shard"), "aghanims shard");
  assert.equal(legacy.asset("item", "item_aghanims_shard"), "assets/item-aghanims_shard.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
