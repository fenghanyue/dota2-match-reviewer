// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_foragers_stats"));
  assert.equal(labels.itemChoice("item_foragers_stats"), true);
  assert.equal(labels.equipmentPriority("foragers_stats"), 2);
  assert.equal(labels.purchaseNote("foragers_stats"), "");
  assert.equal(catalog.item("item_foragers_stats"), "铁树坚果");
  assert.equal(catalog.asset("item", "foragers_stats"), "assets/catalog/item-foragers_stats.webp");
  assert.equal(legacy.item("foragers_stats"), "foragers stats");
  assert.equal(legacy.asset("item", "item_foragers_stats"), "assets/item-foragers_stats.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
