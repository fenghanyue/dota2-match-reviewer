// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_mystic_staff"));
  assert.equal(labels.itemChoice("item_mystic_staff"), true);
  assert.equal(labels.equipmentPriority("mystic_staff"), 1);
  assert.equal(labels.purchaseNote("mystic_staff"), "");
  assert.equal(catalog.item("item_mystic_staff"), "神秘法杖");
  assert.equal(catalog.asset("item", "mystic_staff"), "assets/catalog/item-mystic_staff.webp");
  assert.equal(legacy.item("mystic_staff"), "mystic staff");
  assert.equal(legacy.asset("item", "item_mystic_staff"), "assets/item-mystic_staff.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
