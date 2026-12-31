// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_vindicators_axe"));
  assert.equal(labels.itemChoice("item_vindicators_axe"), true);
  assert.equal(labels.equipmentPriority("vindicators_axe"), 2);
  assert.equal(labels.purchaseNote("vindicators_axe"), "");
  assert.equal(catalog.item("item_vindicators_axe"), "正义之斧");
  assert.equal(catalog.asset("item", "vindicators_axe"), "assets/catalog/item-vindicators_axe.webp");
  assert.equal(legacy.item("vindicators_axe"), "vindicators axe");
  assert.equal(legacy.asset("item", "item_vindicators_axe"), "assets/item-vindicators_axe.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
