// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_elven_tunic"));
  assert.equal(labels.itemChoice("item_elven_tunic"), true);
  assert.equal(labels.equipmentPriority("elven_tunic"), 2);
  assert.equal(labels.purchaseNote("elven_tunic"), "");
  assert.equal(catalog.item("item_elven_tunic"), "精灵外衣");
  assert.equal(catalog.asset("item", "elven_tunic"), "assets/catalog/item-elven_tunic.webp");
  assert.equal(legacy.item("elven_tunic"), "elven tunic");
  assert.equal(legacy.asset("item", "item_elven_tunic"), "assets/item-elven_tunic.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
