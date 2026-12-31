// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ultimate_scepter"));
  assert.equal(labels.itemChoice("item_ultimate_scepter"), true);
  assert.equal(labels.equipmentPriority("ultimate_scepter"), 2);
  assert.equal(labels.purchaseNote("ultimate_scepter"), "");
  assert.equal(catalog.item("item_ultimate_scepter"), "阿哈利姆神杖");
  assert.equal(catalog.asset("item", "ultimate_scepter"), "assets/catalog/item-ultimate_scepter.webp");
  assert.equal(legacy.item("ultimate_scepter"), "ultimate scepter");
  assert.equal(legacy.asset("item", "item_ultimate_scepter"), "assets/item-ultimate_scepter.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
