// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_spider_legs"));
  assert.equal(labels.itemChoice("item_spider_legs"), true);
  assert.equal(labels.equipmentPriority("spider_legs"), 2);
  assert.equal(labels.purchaseNote("spider_legs"), "");
  assert.equal(catalog.item("item_spider_legs"), "网虫腿");
  assert.equal(catalog.asset("item", "spider_legs"), "assets/catalog/item-spider_legs.webp");
  assert.equal(legacy.item("spider_legs"), "spider legs");
  assert.equal(legacy.asset("item", "item_spider_legs"), "assets/item-spider_legs.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
