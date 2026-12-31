// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_cheese"));
  assert.equal(labels.itemChoice("item_cheese"), true);
  assert.equal(labels.equipmentPriority("cheese"), 0);
  assert.equal(labels.purchaseNote("cheese"), "");
  assert.equal(catalog.item("item_cheese"), "奶酪");
  assert.equal(catalog.asset("item", "cheese"), "assets/catalog/item-cheese.webp");
  assert.equal(legacy.item("cheese"), "cheese");
  assert.equal(legacy.asset("item", "item_cheese"), "assets/item-cheese.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
