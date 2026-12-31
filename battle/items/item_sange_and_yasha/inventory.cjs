// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_sange_and_yasha"));
  assert.equal(labels.itemChoice("item_sange_and_yasha"), true);
  assert.equal(labels.equipmentPriority("sange_and_yasha"), 2);
  assert.equal(labels.purchaseNote("sange_and_yasha"), "");
  assert.equal(catalog.item("item_sange_and_yasha"), "散夜对剑");
  assert.equal(catalog.asset("item", "sange_and_yasha"), "assets/catalog/item-sange_and_yasha.webp");
  assert.equal(legacy.item("sange_and_yasha"), "sange and yasha");
  assert.equal(legacy.asset("item", "item_sange_and_yasha"), "assets/item-sange_and_yasha.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
