// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_cloak_of_flames"));
  assert.equal(labels.itemChoice("item_cloak_of_flames"), true);
  assert.equal(labels.equipmentPriority("cloak_of_flames"), 2);
  assert.equal(labels.purchaseNote("cloak_of_flames"), "");
  assert.equal(catalog.item("item_cloak_of_flames"), "火焰斗篷");
  assert.equal(catalog.asset("item", "cloak_of_flames"), "assets/catalog/item-cloak_of_flames.webp");
  assert.equal(legacy.item("cloak_of_flames"), "cloak of flames");
  assert.equal(legacy.asset("item", "item_cloak_of_flames"), "assets/item-cloak_of_flames.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
