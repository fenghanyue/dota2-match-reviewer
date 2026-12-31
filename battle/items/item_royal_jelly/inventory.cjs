// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_royal_jelly"));
  assert.equal(labels.itemChoice("item_royal_jelly"), true);
  assert.equal(labels.equipmentPriority("royal_jelly"), 0);
  assert.equal(labels.purchaseNote("royal_jelly"), "");
  assert.equal(catalog.item("item_royal_jelly"), "蜂王浆");
  assert.equal(catalog.asset("item", "royal_jelly"), "assets/catalog/item-royal_jelly.webp");
  assert.equal(legacy.item("royal_jelly"), "royal jelly");
  assert.equal(legacy.asset("item", "item_royal_jelly"), "assets/item-royal_jelly.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
