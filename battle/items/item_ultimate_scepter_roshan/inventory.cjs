// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ultimate_scepter_roshan"));
  assert.equal(labels.itemChoice("item_ultimate_scepter_roshan"), true);
  assert.equal(labels.equipmentPriority("ultimate_scepter_roshan"), 2);
  assert.equal(labels.purchaseNote("ultimate_scepter_roshan"), "");
  assert.equal(catalog.item("item_ultimate_scepter_roshan"), "阿哈利姆福佑 - 肉山");
  assert.equal(catalog.asset("item", "ultimate_scepter_roshan"), "assets/catalog/item-ultimate_scepter_2.webp");
  assert.equal(legacy.item("ultimate_scepter_roshan"), "ultimate scepter roshan");
  assert.equal(legacy.asset("item", "item_ultimate_scepter_roshan"), "assets/item-ultimate_scepter_roshan.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
