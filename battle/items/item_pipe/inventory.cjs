// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_pipe"));
  assert.equal(labels.itemChoice("item_pipe"), true);
  assert.equal(labels.equipmentPriority("pipe"), 2);
  assert.equal(labels.purchaseNote("pipe"), "");
  assert.equal(catalog.item("item_pipe"), "洞察烟斗");
  assert.equal(catalog.asset("item", "pipe"), "assets/catalog/item-pipe.webp");
  assert.equal(legacy.item("pipe"), "pipe");
  assert.equal(legacy.asset("item", "item_pipe"), "assets/item-pipe.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
