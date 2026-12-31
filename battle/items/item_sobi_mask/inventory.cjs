// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_sobi_mask"));
  assert.equal(labels.itemChoice("item_sobi_mask"), true);
  assert.equal(labels.equipmentPriority("sobi_mask"), 1);
  assert.equal(labels.purchaseNote("sobi_mask"), "");
  assert.equal(catalog.item("item_sobi_mask"), "贤者面罩");
  assert.equal(catalog.asset("item", "sobi_mask"), "assets/catalog/item-sobi_mask.webp");
  assert.equal(legacy.item("sobi_mask"), "sobi mask");
  assert.equal(legacy.asset("item", "item_sobi_mask"), "assets/item-sobi_mask.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
