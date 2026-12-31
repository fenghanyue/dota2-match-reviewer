// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_nothl_sigil"));
  assert.equal(labels.itemChoice("item_nothl_sigil"), true);
  assert.equal(labels.equipmentPriority("nothl_sigil"), 2);
  assert.equal(labels.purchaseNote("nothl_sigil"), "");
  assert.equal(catalog.item("item_nothl_sigil"), "虚无徽记");
  assert.equal(catalog.asset("item", "nothl_sigil"), null);
  assert.equal(legacy.item("nothl_sigil"), "nothl sigil");
  assert.equal(legacy.asset("item", "item_nothl_sigil"), "assets/item-nothl_sigil.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, item: () => ''}};
}

module.exports = {verify, invalid};
