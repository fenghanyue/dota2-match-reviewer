// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_point_booster"));
  assert.equal(labels.itemChoice("item_point_booster"), true);
  assert.equal(labels.equipmentPriority("point_booster"), 1);
  assert.equal(labels.purchaseNote("point_booster"), "");
  assert.equal(catalog.item("item_point_booster"), "精气之球");
  assert.equal(catalog.asset("item", "point_booster"), "assets/catalog/item-point_booster.webp");
  assert.equal(legacy.item("point_booster"), "point booster");
  assert.equal(legacy.asset("item", "item_point_booster"), "assets/item-point_booster.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
