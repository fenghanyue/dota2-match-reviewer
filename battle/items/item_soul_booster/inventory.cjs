// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_soul_booster"));
  assert.equal(labels.itemChoice("item_soul_booster"), true);
  assert.equal(labels.equipmentPriority("soul_booster"), 2);
  assert.equal(labels.purchaseNote("soul_booster"), "");
  assert.equal(catalog.item("item_soul_booster"), "振魂石");
  assert.equal(catalog.asset("item", "soul_booster"), "assets/catalog/item-soul_booster.webp");
  assert.equal(legacy.item("soul_booster"), "soul booster");
  assert.equal(legacy.asset("item", "item_soul_booster"), "assets/item-soul_booster.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
