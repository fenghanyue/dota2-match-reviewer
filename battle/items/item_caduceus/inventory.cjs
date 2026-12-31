// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_caduceus"));
  assert.equal(labels.itemChoice("item_caduceus"), true);
  assert.equal(labels.equipmentPriority("caduceus"), 2);
  assert.equal(labels.purchaseNote("caduceus"), "");
  assert.equal(catalog.item("item_caduceus"), "双蛇杖");
  assert.equal(catalog.asset("item", "caduceus"), "assets/catalog/item-caduceus.webp");
  assert.equal(legacy.item("caduceus"), "caduceus");
  assert.equal(legacy.asset("item", "item_caduceus"), "assets/item-caduceus.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
