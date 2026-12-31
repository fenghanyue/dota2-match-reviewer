// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_aghanims_shard_roshan"));
  assert.equal(labels.itemChoice("item_aghanims_shard_roshan"), true);
  assert.equal(labels.equipmentPriority("aghanims_shard_roshan"), 2);
  assert.equal(labels.purchaseNote("aghanims_shard_roshan"), "");
  assert.equal(catalog.item("item_aghanims_shard_roshan"), "阿哈利姆魔晶 - 消耗品");
  assert.equal(catalog.asset("item", "aghanims_shard_roshan"), "assets/catalog/item-aghanims_shard.webp");
  assert.equal(legacy.item("aghanims_shard_roshan"), "aghanims shard roshan");
  assert.equal(legacy.asset("item", "item_aghanims_shard_roshan"), "assets/item-aghanims_shard_roshan.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
