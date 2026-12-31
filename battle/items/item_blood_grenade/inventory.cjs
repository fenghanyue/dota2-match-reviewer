// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_blood_grenade"));
  assert.equal(labels.itemChoice("item_blood_grenade"), true);
  assert.equal(labels.equipmentPriority("blood_grenade"), 0);
  assert.equal(labels.purchaseNote("blood_grenade"), "");
  assert.equal(catalog.item("item_blood_grenade"), "血腥榴弹");
  assert.equal(catalog.asset("item", "blood_grenade"), "assets/catalog/item-blood_grenade.webp");
  assert.equal(legacy.item("blood_grenade"), "blood grenade");
  assert.equal(legacy.asset("item", "item_blood_grenade"), "assets/item-blood_grenade.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
