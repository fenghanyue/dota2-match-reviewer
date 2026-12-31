// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_third_eye"));
  assert.equal(labels.itemChoice("item_third_eye"), true);
  assert.equal(labels.equipmentPriority("third_eye"), 2);
  assert.equal(labels.purchaseNote("third_eye"), "");
  assert.equal(catalog.item("item_third_eye"), "第三只眼");
  assert.equal(catalog.asset("item", "third_eye"), "assets/catalog/item-third_eye.webp");
  assert.equal(legacy.item("third_eye"), "third eye");
  assert.equal(legacy.asset("item", "item_third_eye"), "assets/item-third_eye.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
