// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enchanted_quiver"));
  assert.equal(labels.itemChoice("item_enchanted_quiver"), true);
  assert.equal(labels.equipmentPriority("enchanted_quiver"), 2);
  assert.equal(labels.purchaseNote("enchanted_quiver"), "");
  assert.equal(catalog.item("item_enchanted_quiver"), "魔力箭袋");
  assert.equal(catalog.asset("item", "enchanted_quiver"), "assets/catalog/item-enchanted_quiver.webp");
  assert.equal(legacy.item("enchanted_quiver"), "enchanted quiver");
  assert.equal(legacy.asset("item", "item_enchanted_quiver"), "assets/item-enchanted_quiver.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
