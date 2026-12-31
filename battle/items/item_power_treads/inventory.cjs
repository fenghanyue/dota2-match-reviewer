// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_power_treads"));
  assert.equal(labels.itemChoice("item_power_treads"), true);
  assert.equal(labels.equipmentPriority("power_treads"), 2);
  assert.equal(labels.purchaseNote("power_treads"), "");
  assert.equal(catalog.item("item_power_treads"), "动力鞋");
  assert.equal(catalog.asset("item", "power_treads"), "assets/catalog/item-power_treads.webp");
  assert.equal(legacy.item("power_treads"), "动力鞋");
  assert.equal(legacy.asset("item", "item_power_treads"), "assets/item-power_treads.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
