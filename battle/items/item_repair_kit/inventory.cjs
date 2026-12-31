// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_repair_kit"));
  assert.equal(labels.itemChoice("item_repair_kit"), true);
  assert.equal(labels.equipmentPriority("repair_kit"), 2);
  assert.equal(labels.purchaseNote("repair_kit"), "");
  assert.equal(catalog.item("item_repair_kit"), "维修器具");
  assert.equal(catalog.asset("item", "repair_kit"), "assets/catalog/item-repair_kit.webp");
  assert.equal(legacy.item("repair_kit"), "repair kit");
  assert.equal(legacy.asset("item", "item_repair_kit"), "assets/item-repair_kit.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
