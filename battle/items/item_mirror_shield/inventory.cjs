// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_mirror_shield"));
  assert.equal(labels.itemChoice("item_mirror_shield"), true);
  assert.equal(labels.equipmentPriority("mirror_shield"), 2);
  assert.equal(labels.purchaseNote("mirror_shield"), "");
  assert.equal(catalog.item("item_mirror_shield"), "神镜盾");
  assert.equal(catalog.asset("item", "mirror_shield"), "assets/catalog/item-mirror_shield.webp");
  assert.equal(legacy.item("mirror_shield"), "mirror shield");
  assert.equal(legacy.asset("item", "item_mirror_shield"), "assets/item-mirror_shield.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
