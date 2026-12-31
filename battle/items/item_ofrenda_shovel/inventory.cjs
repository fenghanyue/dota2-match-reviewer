// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ofrenda_shovel"));
  assert.equal(labels.itemChoice("item_ofrenda_shovel"), true);
  assert.equal(labels.equipmentPriority("ofrenda_shovel"), 2);
  assert.equal(labels.purchaseNote("ofrenda_shovel"), "");
  assert.equal(catalog.item("item_ofrenda_shovel"), "占卜之铲");
  assert.equal(catalog.asset("item", "ofrenda_shovel"), "assets/catalog/item-ofrenda_shovel.webp");
  assert.equal(legacy.item("ofrenda_shovel"), "ofrenda shovel");
  assert.equal(legacy.asset("item", "item_ofrenda_shovel"), "assets/item-ofrenda_shovel.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
