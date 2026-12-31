// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ofrenda"));
  assert.equal(labels.itemChoice("item_ofrenda"), true);
  assert.equal(labels.equipmentPriority("ofrenda"), 2);
  assert.equal(labels.purchaseNote("ofrenda"), "");
  assert.equal(catalog.item("item_ofrenda"), "挚爱回忆");
  assert.equal(catalog.asset("item", "ofrenda"), "assets/catalog/item-ofrenda.webp");
  assert.equal(legacy.item("ofrenda"), "ofrenda");
  assert.equal(legacy.asset("item", "item_ofrenda"), "assets/item-ofrenda.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
