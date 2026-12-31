// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_mithril_hammer"));
  assert.equal(labels.itemChoice("item_mithril_hammer"), true);
  assert.equal(labels.equipmentPriority("mithril_hammer"), 1);
  assert.equal(labels.purchaseNote("mithril_hammer"), "");
  assert.equal(catalog.item("item_mithril_hammer"), "秘银锤");
  assert.equal(catalog.asset("item", "mithril_hammer"), "assets/catalog/item-mithril_hammer.webp");
  assert.equal(legacy.item("mithril_hammer"), "mithril hammer");
  assert.equal(legacy.asset("item", "item_mithril_hammer"), "assets/item-mithril_hammer.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
