// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_blade_mail"));
  assert.equal(labels.itemChoice("item_blade_mail"), true);
  assert.equal(labels.equipmentPriority("blade_mail"), 2);
  assert.equal(labels.purchaseNote("blade_mail"), "");
  assert.equal(catalog.item("item_blade_mail"), "刃甲");
  assert.equal(catalog.asset("item", "blade_mail"), "assets/catalog/item-blade_mail.webp");
  assert.equal(legacy.item("blade_mail"), "blade mail");
  assert.equal(legacy.asset("item", "item_blade_mail"), "assets/item-blade_mail.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
