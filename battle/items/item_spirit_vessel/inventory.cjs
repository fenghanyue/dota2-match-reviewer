// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_spirit_vessel"));
  assert.equal(labels.itemChoice("item_spirit_vessel"), true);
  assert.equal(labels.equipmentPriority("spirit_vessel"), 2);
  assert.equal(labels.purchaseNote("spirit_vessel"), "");
  assert.equal(catalog.item("item_spirit_vessel"), "魂之灵瓮");
  assert.equal(catalog.asset("item", "spirit_vessel"), "assets/catalog/item-spirit_vessel.webp");
  assert.equal(legacy.item("spirit_vessel"), "spirit vessel");
  assert.equal(legacy.asset("item", "item_spirit_vessel"), "assets/item-spirit_vessel.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
