// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ultimate_scepter_2"));
  assert.equal(labels.itemChoice("item_ultimate_scepter_2"), true);
  assert.equal(labels.equipmentPriority("ultimate_scepter_2"), 2);
  assert.equal(labels.purchaseNote("ultimate_scepter_2"), "");
  assert.equal(catalog.item("item_ultimate_scepter_2"), "阿哈利姆福佑");
  assert.equal(catalog.asset("item", "ultimate_scepter_2"), "assets/catalog/item-ultimate_scepter_2.webp");
  assert.equal(legacy.item("ultimate_scepter_2"), "ultimate scepter 2");
  assert.equal(legacy.asset("item", "item_ultimate_scepter_2"), "assets/item-ultimate_scepter_2.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
