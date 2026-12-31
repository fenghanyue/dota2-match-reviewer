// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_dragon_scale"));
  assert.equal(labels.itemChoice("item_dragon_scale"), true);
  assert.equal(labels.equipmentPriority("dragon_scale"), 2);
  assert.equal(labels.purchaseNote("dragon_scale"), "");
  assert.equal(catalog.item("item_dragon_scale"), "炎龙之鳞");
  assert.equal(catalog.asset("item", "dragon_scale"), "assets/catalog/item-dragon_scale.webp");
  assert.equal(legacy.item("dragon_scale"), "dragon scale");
  assert.equal(legacy.asset("item", "item_dragon_scale"), "assets/item-dragon_scale.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
