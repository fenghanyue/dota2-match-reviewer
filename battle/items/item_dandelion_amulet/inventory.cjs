// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_dandelion_amulet"));
  assert.equal(labels.itemChoice("item_dandelion_amulet"), true);
  assert.equal(labels.equipmentPriority("dandelion_amulet"), 2);
  assert.equal(labels.purchaseNote("dandelion_amulet"), "");
  assert.equal(catalog.item("item_dandelion_amulet"), "蒲公英护符");
  assert.equal(catalog.asset("item", "dandelion_amulet"), "assets/catalog/item-dandelion_amulet.webp");
  assert.equal(legacy.item("dandelion_amulet"), "dandelion amulet");
  assert.equal(legacy.asset("item", "item_dandelion_amulet"), "assets/item-dandelion_amulet.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
