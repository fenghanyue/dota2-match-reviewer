// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_vitality_booster"));
  assert.equal(labels.itemChoice("item_vitality_booster"), true);
  assert.equal(labels.equipmentPriority("vitality_booster"), 1);
  assert.equal(labels.purchaseNote("vitality_booster"), "");
  assert.equal(catalog.item("item_vitality_booster"), "活力之球");
  assert.equal(catalog.asset("item", "vitality_booster"), "assets/catalog/item-vitality_booster.webp");
  assert.equal(legacy.item("vitality_booster"), "vitality booster");
  assert.equal(legacy.asset("item", "item_vitality_booster"), "assets/item-vitality_booster.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
