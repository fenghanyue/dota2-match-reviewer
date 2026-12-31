// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_gloves"));
  assert.equal(labels.itemChoice("item_gloves"), true);
  assert.equal(labels.equipmentPriority("gloves"), 1);
  assert.equal(labels.purchaseNote("gloves"), "");
  assert.equal(catalog.item("item_gloves"), "加速手套");
  assert.equal(catalog.asset("item", "gloves"), "assets/catalog/item-gloves.webp");
  assert.equal(legacy.item("gloves"), "gloves");
  assert.equal(legacy.asset("item", "item_gloves"), "assets/item-gloves.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
