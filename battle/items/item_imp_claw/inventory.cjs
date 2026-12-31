// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_imp_claw"));
  assert.equal(labels.itemChoice("item_imp_claw"), true);
  assert.equal(labels.equipmentPriority("imp_claw"), 2);
  assert.equal(labels.purchaseNote("imp_claw"), "");
  assert.equal(catalog.item("item_imp_claw"), "魔童之爪");
  assert.equal(catalog.asset("item", "imp_claw"), "assets/catalog/item-imp_claw.webp");
  assert.equal(legacy.item("imp_claw"), "imp claw");
  assert.equal(legacy.asset("item", "item_imp_claw"), "assets/item-imp_claw.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
