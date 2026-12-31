// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ballista"));
  assert.equal(labels.itemChoice("item_ballista"), true);
  assert.equal(labels.equipmentPriority("ballista"), 2);
  assert.equal(labels.purchaseNote("ballista"), "");
  assert.equal(catalog.item("item_ballista"), "弩炮");
  assert.equal(catalog.asset("item", "ballista"), "assets/catalog/item-ballista.webp");
  assert.equal(legacy.item("ballista"), "ballista");
  assert.equal(legacy.asset("item", "item_ballista"), "assets/item-ballista.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
