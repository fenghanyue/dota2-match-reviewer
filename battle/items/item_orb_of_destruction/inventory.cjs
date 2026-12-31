// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_orb_of_destruction"));
  assert.equal(labels.itemChoice("item_orb_of_destruction"), true);
  assert.equal(labels.equipmentPriority("orb_of_destruction"), 2);
  assert.equal(labels.purchaseNote("orb_of_destruction"), "");
  assert.equal(catalog.item("item_orb_of_destruction"), "毁灭灵球");
  assert.equal(catalog.asset("item", "orb_of_destruction"), "assets/catalog/item-orb_of_destruction.webp");
  assert.equal(legacy.item("orb_of_destruction"), "orb of destruction");
  assert.equal(legacy.asset("item", "item_orb_of_destruction"), "assets/item-orb_of_destruction.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
