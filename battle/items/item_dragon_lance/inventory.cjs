// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_dragon_lance"));
  assert.equal(labels.itemChoice("item_dragon_lance"), true);
  assert.equal(labels.equipmentPriority("dragon_lance"), 2);
  assert.equal(labels.purchaseNote("dragon_lance"), "");
  assert.equal(catalog.item("item_dragon_lance"), "魔龙枪");
  assert.equal(catalog.asset("item", "dragon_lance"), "assets/catalog/item-dragon_lance.webp");
  assert.equal(legacy.item("dragon_lance"), "dragon lance");
  assert.equal(legacy.asset("item", "item_dragon_lance"), "assets/item-dragon_lance.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
