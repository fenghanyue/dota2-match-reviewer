// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_angels_demise"));
  assert.equal(labels.itemChoice("item_angels_demise"), true);
  assert.equal(labels.equipmentPriority("angels_demise"), 2);
  assert.equal(labels.purchaseNote("angels_demise"), "");
  assert.equal(catalog.item("item_angels_demise"), "绝刃");
  assert.equal(catalog.asset("item", "angels_demise"), "assets/catalog/item-angels_demise.webp");
  assert.equal(legacy.item("angels_demise"), "angels demise");
  assert.equal(legacy.asset("item", "item_angels_demise"), "assets/item-angels_demise.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
