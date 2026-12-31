// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enchanted_mango"));
  assert.equal(labels.itemChoice("item_enchanted_mango"), true);
  assert.equal(labels.equipmentPriority("enchanted_mango"), 0);
  assert.equal(labels.purchaseNote("enchanted_mango"), "");
  assert.equal(catalog.item("item_enchanted_mango"), "魔法芒果");
  assert.equal(catalog.asset("item", "enchanted_mango"), "assets/catalog/item-enchanted_mango.webp");
  assert.equal(legacy.item("enchanted_mango"), "enchanted mango");
  assert.equal(legacy.asset("item", "item_enchanted_mango"), "assets/item-enchanted_mango.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
