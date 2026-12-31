// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_aegis"));
  assert.equal(labels.itemChoice("item_aegis"), true);
  assert.equal(labels.equipmentPriority("aegis"), 2);
  assert.equal(labels.purchaseNote("aegis"), "");
  assert.equal(catalog.item("item_aegis"), "不朽之守护");
  assert.equal(catalog.asset("item", "aegis"), "assets/catalog/item-aegis.webp");
  assert.equal(legacy.item("aegis"), "aegis");
  assert.equal(legacy.asset("item", "item_aegis"), "assets/item-aegis.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
