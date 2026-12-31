// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_dezun_bloodrite"));
  assert.equal(labels.itemChoice("item_dezun_bloodrite"), true);
  assert.equal(labels.equipmentPriority("dezun_bloodrite"), 2);
  assert.equal(labels.purchaseNote("dezun_bloodrite"), "");
  assert.equal(catalog.item("item_dezun_bloodrite"), "德尊血式");
  assert.equal(catalog.asset("item", "dezun_bloodrite"), "assets/catalog/item-dezun_bloodrite.webp");
  assert.equal(legacy.item("dezun_bloodrite"), "dezun bloodrite");
  assert.equal(legacy.asset("item", "item_dezun_bloodrite"), "assets/item-dezun_bloodrite.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
