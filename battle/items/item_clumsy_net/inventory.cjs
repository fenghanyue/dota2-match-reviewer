// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_clumsy_net"));
  assert.equal(labels.itemChoice("item_clumsy_net"), true);
  assert.equal(labels.equipmentPriority("clumsy_net"), 2);
  assert.equal(labels.purchaseNote("clumsy_net"), "");
  assert.equal(catalog.item("item_clumsy_net"), "笨拙渔网");
  assert.equal(catalog.asset("item", "clumsy_net"), "assets/catalog/item-clumsy_net.webp");
  assert.equal(legacy.item("clumsy_net"), "clumsy net");
  assert.equal(legacy.asset("item", "item_clumsy_net"), "assets/item-clumsy_net.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
