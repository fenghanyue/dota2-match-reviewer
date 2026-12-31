// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_staff_of_wizardry"));
  assert.equal(labels.itemChoice("item_staff_of_wizardry"), true);
  assert.equal(labels.equipmentPriority("staff_of_wizardry"), 1);
  assert.equal(labels.purchaseNote("staff_of_wizardry"), "");
  assert.equal(catalog.item("item_staff_of_wizardry"), "魔力法杖");
  assert.equal(catalog.asset("item", "staff_of_wizardry"), "assets/catalog/item-staff_of_wizardry.webp");
  assert.equal(legacy.item("staff_of_wizardry"), "staff of wizardry");
  assert.equal(legacy.asset("item", "item_staff_of_wizardry"), "assets/item-staff_of_wizardry.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
