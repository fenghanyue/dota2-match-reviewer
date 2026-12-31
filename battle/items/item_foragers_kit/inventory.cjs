// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_foragers_kit"));
  assert.equal(labels.itemChoice("item_foragers_kit"), true);
  assert.equal(labels.equipmentPriority("foragers_kit"), 2);
  assert.equal(labels.purchaseNote("foragers_kit"), "");
  assert.equal(catalog.item("item_foragers_kit"), "采菌套具");
  assert.equal(catalog.asset("item", "foragers_kit"), "assets/catalog/item-foragers_kit.webp");
  assert.equal(legacy.item("foragers_kit"), "foragers kit");
  assert.equal(legacy.asset("item", "item_foragers_kit"), "assets/item-foragers_kit.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
