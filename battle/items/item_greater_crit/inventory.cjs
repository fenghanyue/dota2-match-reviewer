// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_greater_crit"));
  assert.equal(labels.itemChoice("item_greater_crit"), true);
  assert.equal(labels.equipmentPriority("greater_crit"), 2);
  assert.equal(labels.purchaseNote("greater_crit"), "");
  assert.equal(catalog.item("item_greater_crit"), "代达罗斯之殇");
  assert.equal(catalog.asset("item", "greater_crit"), "assets/catalog/item-greater_crit.webp");
  assert.equal(legacy.item("greater_crit"), "greater crit");
  assert.equal(legacy.asset("item", "item_greater_crit"), "assets/item-greater_crit.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
