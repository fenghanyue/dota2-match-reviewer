// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ex_machina"));
  assert.equal(labels.itemChoice("item_ex_machina"), true);
  assert.equal(labels.equipmentPriority("ex_machina"), 2);
  assert.equal(labels.purchaseNote("ex_machina"), "");
  assert.equal(catalog.item("item_ex_machina"), "机械之心");
  assert.equal(catalog.asset("item", "ex_machina"), "assets/catalog/item-ex_machina.webp");
  assert.equal(legacy.item("ex_machina"), "ex machina");
  assert.equal(legacy.asset("item", "item_ex_machina"), "assets/item-ex_machina.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
