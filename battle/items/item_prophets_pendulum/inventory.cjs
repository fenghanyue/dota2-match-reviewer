// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_prophets_pendulum"));
  assert.equal(labels.itemChoice("item_prophets_pendulum"), true);
  assert.equal(labels.equipmentPriority("prophets_pendulum"), 2);
  assert.equal(labels.purchaseNote("prophets_pendulum"), "");
  assert.equal(catalog.item("item_prophets_pendulum"), "先知灵摆");
  assert.equal(catalog.asset("item", "prophets_pendulum"), "assets/catalog/item-prophets_pendulum.webp");
  assert.equal(legacy.item("prophets_pendulum"), "prophets pendulum");
  assert.equal(legacy.asset("item", "item_prophets_pendulum"), "assets/item-prophets_pendulum.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
