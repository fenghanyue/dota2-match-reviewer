// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_eye_of_the_vizier"));
  assert.equal(labels.itemChoice("item_eye_of_the_vizier"), true);
  assert.equal(labels.equipmentPriority("eye_of_the_vizier"), 2);
  assert.equal(labels.purchaseNote("eye_of_the_vizier"), "");
  assert.equal(catalog.item("item_eye_of_the_vizier"), "维齐尔之眼");
  assert.equal(catalog.asset("item", "eye_of_the_vizier"), "assets/catalog/item-enhancement_keen_eyed.webp");
  assert.equal(legacy.item("eye_of_the_vizier"), "eye of the vizier");
  assert.equal(legacy.asset("item", "item_eye_of_the_vizier"), "assets/item-eye_of_the_vizier.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
