// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_royale_with_cheese"));
  assert.equal(labels.itemChoice("item_royale_with_cheese"), true);
  assert.equal(labels.equipmentPriority("royale_with_cheese"), 2);
  assert.equal(labels.purchaseNote("royale_with_cheese"), "");
  assert.equal(catalog.item("item_royale_with_cheese"), "奶酪块");
  assert.equal(catalog.asset("item", "royale_with_cheese"), "assets/catalog/item-royale_with_cheese.webp");
  assert.equal(legacy.item("royale_with_cheese"), "royale with cheese");
  assert.equal(legacy.asset("item", "item_royale_with_cheese"), "assets/item-royale_with_cheese.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
