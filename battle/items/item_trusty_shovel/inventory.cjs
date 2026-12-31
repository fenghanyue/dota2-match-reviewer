// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_trusty_shovel"));
  assert.equal(labels.itemChoice("item_trusty_shovel"), true);
  assert.equal(labels.equipmentPriority("trusty_shovel"), 2);
  assert.equal(labels.purchaseNote("trusty_shovel"), "");
  assert.equal(catalog.item("item_trusty_shovel"), "可靠铁铲");
  assert.equal(catalog.asset("item", "trusty_shovel"), "assets/catalog/item-ofrenda_shovel.webp");
  assert.equal(legacy.item("trusty_shovel"), "trusty shovel");
  assert.equal(legacy.asset("item", "item_trusty_shovel"), "assets/item-trusty_shovel.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
