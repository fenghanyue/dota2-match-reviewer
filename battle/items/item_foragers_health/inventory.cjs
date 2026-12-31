// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_foragers_health"));
  assert.equal(labels.itemChoice("item_foragers_health"), true);
  assert.equal(labels.equipmentPriority("foragers_health"), 2);
  assert.equal(labels.purchaseNote("foragers_health"), "");
  assert.equal(catalog.item("item_foragers_health"), "活力伞菌");
  assert.equal(catalog.asset("item", "foragers_health"), "assets/catalog/item-foragers_health.webp");
  assert.equal(legacy.item("foragers_health"), "foragers health");
  assert.equal(legacy.asset("item", "item_foragers_health"), "assets/item-foragers_health.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
