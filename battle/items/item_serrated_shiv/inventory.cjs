// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_serrated_shiv"));
  assert.equal(labels.itemChoice("item_serrated_shiv"), true);
  assert.equal(labels.equipmentPriority("serrated_shiv"), 2);
  assert.equal(labels.purchaseNote("serrated_shiv"), "");
  assert.equal(catalog.item("item_serrated_shiv"), "锯齿短刀");
  assert.equal(catalog.asset("item", "serrated_shiv"), "assets/catalog/item-serrated_shiv.webp");
  assert.equal(legacy.item("serrated_shiv"), "serrated shiv");
  assert.equal(legacy.asset("item", "item_serrated_shiv"), "assets/item-serrated_shiv.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
