// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_dormant_curio"));
  assert.equal(labels.itemChoice("item_dormant_curio"), true);
  assert.equal(labels.equipmentPriority("dormant_curio"), 2);
  assert.equal(labels.purchaseNote("dormant_curio"), "");
  assert.equal(catalog.item("item_dormant_curio"), "休眠珍品");
  assert.equal(catalog.asset("item", "dormant_curio"), "assets/catalog/item-dormant_curio.webp");
  assert.equal(legacy.item("dormant_curio"), "dormant curio");
  assert.equal(legacy.asset("item", "item_dormant_curio"), "assets/item-dormant_curio.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
