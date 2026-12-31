// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_spy_gadget"));
  assert.equal(labels.itemChoice("item_spy_gadget"), true);
  assert.equal(labels.equipmentPriority("spy_gadget"), 2);
  assert.equal(labels.purchaseNote("spy_gadget"), "");
  assert.equal(catalog.item("item_spy_gadget"), "望远镜");
  assert.equal(catalog.asset("item", "spy_gadget"), "assets/catalog/item-spy_gadget.webp");
  assert.equal(legacy.item("spy_gadget"), "spy gadget");
  assert.equal(legacy.asset("item", "item_spy_gadget"), "assets/item-spy_gadget.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
